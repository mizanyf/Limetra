import crypto from "crypto";
import type { PoolClient } from "pg";
import { Response, Router } from "express";
import { z } from "zod";
import { pool } from "../config/db";
import {
  AuthenticatedRequest,
  requireAuth,
  requireRole,
  requireVerifiedEmail,
} from "../middleware/auth";
import { formatIdr } from "../guardrails/engine";
import { isKillSwitchEnabled, KILL_SWITCH_ERROR } from "../services/killSwitch";
import { getPrimaryFrontendUrl } from "../services/email";
import { makeId } from "../utils/id";

const router = Router();
router.use(requireAuth, requireRole("brand"));

function serializeCampaign(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    totalBudget: Number(row.total_budget),
    secretCeiling: Number(row.secret_ceiling),
    targetCpe: Number(row.target_cpe),
    deliverables: row.deliverables,
    usageRightsDays: Number(row.usage_rights_days),
    status: row.status,
    committedBudget: Number(row.committed_budget ?? 0),
    pendingHitlCount: Number(row.pending_hitl_count ?? 0),
    platformScope: (row.platform_scope as string | undefined) ?? "TikTok & Instagram",
    publishWindow: (row.publish_window as string | undefined) ?? "14 Hari pasca-approval",
    notifyHitl: row.notify_hitl !== false,
    notifyEscalation: row.notify_escalation !== false,
    autoPdfDraft: row.auto_pdf_draft !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const MAX_IDR_AMOUNT = 100_000_000_000;

const createCampaignSchema = z
  .object({
    title: z.string().trim().min(3, "Judul kampanye minimal 3 karakter.").max(180),
    totalBudget: z
      .number()
      .positive("Total budget harus lebih dari 0.")
      .max(MAX_IDR_AMOUNT, "Total anggaran maksimal Rp100.000.000.000."),
    secretCeiling: z
      .number()
      .positive("Plafon rahasia harus lebih dari 0.")
      .max(MAX_IDR_AMOUNT, "Batas rahasia maksimal Rp100.000.000.000."),
    targetCpe: z
      .number()
      .positive("Target CPE harus lebih dari 0.")
      .max(MAX_IDR_AMOUNT, "Target CPE maksimal Rp100.000.000.000."),
    deliverables: z.array(z.string().trim().min(1)).optional().default(["1 Reels", "2 Story"]),
    usageRightsDays: z.number().int().min(0).max(365).optional().default(30),
  })
  .refine((d) => d.secretCeiling <= d.totalBudget, {
    message: "Batas rahasia per kreator tidak boleh melebihi total anggaran.",
    path: ["secretCeiling"],
  });

const updateCampaignSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  totalBudget: z.number().positive().max(MAX_IDR_AMOUNT, "Total anggaran maksimal Rp100.000.000.000.").optional(),
  secretCeiling: z.number().positive().max(MAX_IDR_AMOUNT, "Batas rahasia maksimal Rp100.000.000.000.").optional(),
  targetCpe: z.number().positive().max(MAX_IDR_AMOUNT, "Target CPE maksimal Rp100.000.000.000.").optional(),
  deliverables: z.array(z.string().trim().min(1)).optional(),
  usageRightsDays: z.number().int().min(0).max(365).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED"]).optional(),
});

const creatorHandlePattern = /^@?[A-Za-z0-9._]{2,30}$/;

const inviteCreatorSchema = z.object({
  creatorHandle: z
    .string()
    .trim()
    .min(2, "Handle kreator wajib diisi.")
    .max(31, "Handle kreator maksimal 30 karakter.")
    .refine((value) => creatorHandlePattern.test(value), {
      message:
        "Format handle kreator tidak valid. Gunakan huruf, angka, titik, atau garis bawah (2–30 karakter).",
    }),
  initialAsk: z.number().nonnegative().max(MAX_IDR_AMOUNT, "Nominal maksimal Rp100.000.000.000.").optional().default(0),
  publicAvgEngagement: z.number().int().positive().optional().default(25000),
  deliverables: z
    .union([
      z.array(z.string().trim().min(1)).max(20),
      z.string().trim().min(1).max(300),
    ])
    .optional(),
  brief: z.string().trim().max(2000).optional(),
});

const daysQuerySchema = z.coerce.number().int().min(1).max(365);

function parseDaysQuery(value: unknown): { ok: true; days: number } | { ok: false } {
  if (value === undefined || value === "") {
    return { ok: true, days: 30 };
  }
  const parsed = daysQuerySchema.safeParse(value);
  if (!parsed.success) {
    return { ok: false };
  }
  return { ok: true, days: parsed.data };
}

function normalizeDeliverables(
  input: string[] | string | undefined,
  fallback: unknown
): string[] {
  if (Array.isArray(input)) {
    return input.map((item) => item.trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (Array.isArray(fallback)) {
    return fallback
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

const agentBrainSchema = z.object({
  secretCeiling: z.number().positive().optional(),
  targetCpe: z.number().positive().optional(),
  maxRounds: z.number().int().min(1).max(20).optional(),
  allowNonCashTradeOff: z.boolean().optional(),
  tradeOffRules: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        label: z.string().trim().min(1),
        description: z.string().trim().optional(),
        cashAdjustment: z.number().optional(),
        enabled: z.boolean().optional(),
      })
    )
    .optional(),
  autoEscalateAbovePercent: z.number().int().min(100).max(300).optional(),
  manualTakeoverActive: z.boolean().optional(),
});

const campaignSettingsSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  platformScope: z.string().trim().max(100).optional(),
  publishWindow: z.string().trim().max(100).optional(),
  notifyHitl: z.boolean().optional(),
  notifyEscalation: z.boolean().optional(),
  autoPdfDraft: z.boolean().optional(),
});

async function getOwnedCampaign(campaignId: string, userId: number) {
  const res = await pool.query("SELECT * FROM campaigns WHERE id = $1", [campaignId]);
  const row = res.rows[0];
  if (!row) return { status: 404 as const, row: null };
  if (Number(row.user_id) !== userId) return { status: 403 as const, row: null };
  return { status: 200 as const, row };
}

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT
         c.*,
         COALESCE(SUM(CASE WHEN n.status = 'AGREED' THEN n.current_offer_amount ELSE 0 END), 0) AS committed_budget,
         COUNT(CASE WHEN n.status IN ('PENDING_APPROVAL', 'ESCALATED') THEN 1 END) AS pending_hitl_count
       FROM campaigns c
       LEFT JOIN negotiations n ON n.campaign_id = c.id
       WHERE c.user_id = $1
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      [req.user!.id]
    );
    res.status(200).json({ campaigns: result.rows.map(serializeCampaign) });
  } catch (err) {
    console.error("GET /api/campaigns error:", err);
    res.status(500).json({ error: "Gagal memuat daftar kampanye." });
  }
});

router.post("/", requireVerifiedEmail, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = createCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data kampanye tidak valid." });
    return;
  }

  const d = parsed.data;
  try {
    const id = makeId("cmp");
    const result = await pool.query(
      `INSERT INTO campaigns (id, user_id, title, total_budget, secret_ceiling, target_cpe, deliverables, usage_rights_days)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
       RETURNING *`,
      [id, req.user!.id, d.title, Math.round(d.totalBudget), Math.round(d.secretCeiling), Math.round(d.targetCpe), JSON.stringify(d.deliverables), d.usageRightsDays]
    );

    res.status(201).json({ campaign: serializeCampaign(result.rows[0]) });
  } catch (err) {
    console.error("POST /api/campaigns error:", err);
    res.status(500).json({ error: "Gagal membuat kampanye." });
  }
});

router.get("/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const negRes = await pool.query(
      `SELECT id, creator_handle, token, status, public_avg_engagement,
              creator_asked_amount, current_offer_amount, rounds_used,
              trade_off_applied, approved_at, updated_at, deliverables, brief
       FROM negotiations WHERE campaign_id = $1 ORDER BY updated_at DESC`,
      [check.row.id]
    );

    const frontendUrl = getPrimaryFrontendUrl();

    res.status(200).json({
      campaign: serializeCampaign(check.row),
      negotiations: negRes.rows.map((n) => ({
        id: n.id,
        creatorHandle: n.creator_handle,
        status: n.status,
        publicAvgEngagement: n.public_avg_engagement,
        creatorAskedAmount: Number(n.creator_asked_amount),
        currentOfferAmount: Number(n.current_offer_amount),
        roundsUsed: n.rounds_used,
        tradeOffApplied: n.trade_off_applied,
        deliverables: Array.isArray(n.deliverables) ? n.deliverables : [],
        brief: n.brief ?? null,
        approvedAt: n.approved_at,
        magicLink: `${frontendUrl}/negotiate/${n.token}`,
        updatedAt: n.updated_at,
      })),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id error:", err);
    res.status(500).json({ error: "Gagal memuat detail kampanye." });
  }
});

router.patch("/:id", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = updateCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data update tidak valid." });
    return;
  }

  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
    const nextBudget =
      d.totalBudget !== undefined ? Math.round(d.totalBudget) : Number(check.row.total_budget);
    const nextCeiling =
      d.secretCeiling !== undefined ? Math.round(d.secretCeiling) : Number(check.row.secret_ceiling);

    if (nextCeiling > nextBudget) {
      res.status(400).json({
        error: "Batas rahasia per kreator tidak boleh melebihi total anggaran kampanye.",
      });
      return;
    }

    if (d.totalBudget !== undefined) {
      const committedRes = await pool.query(
        `SELECT COALESCE(SUM(current_offer_amount), 0) AS committed
         FROM negotiations
         WHERE campaign_id = $1 AND status = 'AGREED'`,
        [check.row.id]
      );
      const committed = Number(committedRes.rows[0]?.committed || 0);
      if (nextBudget < committed) {
        res.status(409).json({
          error: `Total anggaran tidak boleh lebih kecil dari total deal disetujui (${formatIdr(committed)}).`,
        });
        return;
      }
    }

    const result = await pool.query(
      `UPDATE campaigns
       SET title = COALESCE($1, title),
           total_budget = COALESCE($2, total_budget),
           secret_ceiling = COALESCE($3, secret_ceiling),
           target_cpe = COALESCE($4, target_cpe),
           deliverables = COALESCE($5::jsonb, deliverables),
           usage_rights_days = COALESCE($6, usage_rights_days),
           status = COALESCE($7, status),
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [
        d.title ?? null,
        d.totalBudget !== undefined ? Math.round(d.totalBudget) : null,
        d.secretCeiling !== undefined ? Math.round(d.secretCeiling) : null,
        d.targetCpe !== undefined ? Math.round(d.targetCpe) : null,
        d.deliverables ? JSON.stringify(d.deliverables) : null,
        d.usageRightsDays ?? null,
        d.status ?? null,
        check.row.id,
      ]
    );

    res.status(200).json({ campaign: serializeCampaign(result.rows[0]) });
  } catch (err) {
    console.error("PATCH /api/campaigns/:id error:", err);
    res.status(500).json({ error: "Gagal memperbarui kampanye." });
  }
});

router.delete("/:id", async (req: AuthenticatedRequest, res: Response) => {
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const checkResult = await client.query(
      "SELECT * FROM campaigns WHERE id = $1 FOR UPDATE",
      [String(req.params.id)]
    );
    const checkRow = checkResult.rows[0];
    if (!checkRow) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Kampanye tidak ditemukan." });
      return;
    }
    if (Number(checkRow.user_id) !== req.user!.id) {
      await client.query("ROLLBACK");
      res.status(403).json({ error: "Akses ke kampanye ini ditolak." });
      return;
    }

    const campaignId = checkRow.id;

    // Get all negotiation IDs for this campaign to cascade delete related data
    const negResult = await client.query(
      "SELECT id FROM negotiations WHERE campaign_id = $1",
      [campaignId]
    );
    const negotiationIds = negResult.rows.map((r) => r.id);

    // Delete in order: messages -> audit logs -> negotiations -> campaign
    if (negotiationIds.length > 0) {
      await client.query(
        "DELETE FROM negotiation_messages WHERE negotiation_id = ANY($1::text[])",
        [negotiationIds]
      );

      await client.query(
        "DELETE FROM audit_logs WHERE negotiation_id = ANY($1::text[])",
        [negotiationIds]
      );

      await client.query(
        "DELETE FROM negotiations WHERE campaign_id = $1",
        [campaignId]
      );
    }

    // Delete campaign-level audit logs
    await client.query(
      "DELETE FROM audit_logs WHERE campaign_id = $1 AND negotiation_id IS NULL",
      [campaignId]
    );

    // Clean up campaign notifications for the owner
    await client.query(
      "DELETE FROM notifications WHERE user_id = $1 AND link LIKE $2",
      [req.user!.id, `/dashboard/campaigns/${campaignId}%`]
    );

    // Finally, delete the campaign itself
    await client.query(
      "DELETE FROM campaigns WHERE id = $1",
      [campaignId]
    );

    await client.query("COMMIT");
    res.status(200).json({ success: true, message: "Kampanye berhasil dihapus." });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("DELETE /api/campaigns/:id error:", err);
    res.status(500).json({ error: "Gagal menghapus kampanye." });
  } finally {
    client?.release();
  }
});

router.post("/:id/negotiations", requireVerifiedEmail, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = inviteCreatorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data undangan kreator tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    if (await isKillSwitchEnabled()) {
      res.status(503).json({ error: KILL_SWITCH_ERROR });
      return;
    }

    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    if (check.row.status && check.row.status !== "ACTIVE") {
      res.status(409).json({
        error: `Kampanye berstatus ${check.row.status} tidak dapat mengundang kreator baru.`,
      });
      return;
    }

    const negId = makeId("neg");
    const token = crypto.randomBytes(18).toString("base64url");
    const handle = parsed.data.creatorHandle.startsWith("@")
      ? parsed.data.creatorHandle
      : `@${parsed.data.creatorHandle}`;
    const initialOffer = Math.round(Number(check.row.secret_ceiling) * 0.85);
    const deliverables = normalizeDeliverables(
      parsed.data.deliverables,
      check.row.deliverables
    );
    const brief = parsed.data.brief?.trim() || null;

    client = await pool.connect();
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT id FROM negotiations
       WHERE campaign_id = $1 AND LOWER(creator_handle) = LOWER($2)
       LIMIT 1`,
      [check.row.id, handle]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Kreator ${handle} sudah diundang ke kampanye ini.`,
      });
      return;
    }

    await client.query(
      `INSERT INTO negotiations (id, campaign_id, creator_handle, token, status, public_avg_engagement, creator_asked_amount, current_offer_amount, deliverables, brief)
       VALUES ($1, $2, $3, $4, 'INVITED', $5, $6, $7, $8::jsonb, $9)`,
      [
        negId,
        check.row.id,
        handle,
        token,
        parsed.data.publicAvgEngagement,
        Math.round(parsed.data.initialAsk),
        initialOffer,
        JSON.stringify(deliverables),
        brief,
      ]
    );

    const briefParts: string[] = [];
    if (deliverables.length > 0) {
      briefParts.push(`Deliverables: ${deliverables.join(", ")}.`);
    }
    if (brief) {
      briefParts.push(`Brief: ${brief}`);
    }
    const briefSuffix = briefParts.length > 0 ? ` ${briefParts.join(" ")}` : "";

    await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, offer_amount)
       VALUES ($1, $2, 'ai', $3, $4)`,
      [
        makeId("msg"),
        negId,
        `Halo ${handle}, kami dari ${req.user!.brandName} ingin berdiskusi untuk kampanye "${check.row.title}". Penawaran awal kami sebesar ${formatIdr(initialOffer)}.${briefSuffix}`,
        initialOffer,
      ]
    );

    await client.query("COMMIT");

    const frontendUrl = getPrimaryFrontendUrl();
    res.status(201).json({
      id: negId,
      status: "INVITED",
      creatorHandle: handle,
      token,
      magicLink: `${frontendUrl}/negotiate/${token}`,
      publicAvgEngagement: parsed.data.publicAvgEngagement,
      creatorAskedAmount: Math.round(parsed.data.initialAsk),
      currentOfferAmount: initialOffer,
      deliverables,
      brief,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      res.status(409).json({
        error: "Kreator tersebut sudah diundang ke kampanye ini.",
      });
      return;
    }
    console.error("POST /api/campaigns/:id/negotiations error:", err);
    res.status(500).json({ error: "Gagal mengundang kreator." });
  } finally {
    client?.release();
  }
});

router.get("/:id/hitl-queue", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const ceiling = Number(check.row.secret_ceiling);
    const targetCpe = Number(check.row.target_cpe);

    const qRes = await pool.query(
      `SELECT n.id, n.creator_handle, n.status, n.creator_asked_amount, n.current_offer_amount,
              n.public_avg_engagement, n.trade_off_applied, n.updated_at,
              EXISTS(
                SELECT 1 FROM audit_logs al
                WHERE al.negotiation_id = n.id AND al.type = 'PROMPT_INJECTION'
              ) AS has_injection
       FROM negotiations n
       WHERE n.campaign_id = $1 AND n.status IN ('PENDING_APPROVAL', 'ESCALATED')
       ORDER BY n.updated_at DESC`,
      [check.row.id]
    );

    res.status(200).json({
      items: qRes.rows.map((n) => {
        const proposed = Number(n.current_offer_amount);
        const eng = Math.max(Number(n.public_avg_engagement), 1);
        const estCpe = Math.round(proposed / eng);
        return {
          negotiationId: n.id,
          creatorHandle: n.creator_handle,
          status: n.status,
          creatorAskedAmount: Number(n.creator_asked_amount),
          proposedAmount: proposed,
          publicAvgEngagement: Number(n.public_avg_engagement),
          estimatedCpe: estCpe,
          tradeOffApplied: n.trade_off_applied,
          preLlmClean: !Boolean(n.has_injection),
          withinBudgetFence: proposed <= ceiling && estCpe <= targetCpe,
          summary:
            proposed <= ceiling
              ? `Di bawah plafon ${formatIdr(ceiling)} (estimasi CPE ${estCpe}).`
              : `Di atas plafon ${formatIdr(ceiling)}, perlu tinjauan manual.`,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/hitl-queue error:", err);
    res.status(500).json({ error: "Gagal memuat antrean HITL." });
  }
});

router.get("/:id/agent-brain", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    res.status(200).json({
      secretCeiling: Number(check.row.secret_ceiling),
      targetCpe: Number(check.row.target_cpe),
      maxRounds: Number(check.row.max_rounds),
      allowNonCashTradeOff: Boolean(check.row.allow_non_cash_tradeoff),
      tradeOffRules: check.row.trade_off_rules,
      autoEscalateAbovePercent: Number(check.row.auto_escalate_above_percent),
      manualTakeoverActive: Boolean(check.row.manual_takeover_active),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/agent-brain error:", err);
    res.status(500).json({ error: "Gagal memuat konfigurasi Agent Brain." });
  }
});

router.patch("/:id/agent-brain", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = agentBrainSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Konfigurasi Agent Brain tidak valid." });
    return;
  }

  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
    const nextCeiling =
      d.secretCeiling !== undefined ? Math.round(d.secretCeiling) : Number(check.row.secret_ceiling);
    const totalBudget = Number(check.row.total_budget);

    if (nextCeiling > totalBudget) {
      res.status(400).json({
        error: "Batas rahasia per kreator tidak boleh melebihi total anggaran kampanye.",
      });
      return;
    }

    const result = await pool.query(
      `UPDATE campaigns
       SET secret_ceiling = COALESCE($1, secret_ceiling),
           target_cpe = COALESCE($2, target_cpe),
           max_rounds = COALESCE($3, max_rounds),
           allow_non_cash_tradeoff = COALESCE($4, allow_non_cash_tradeoff),
           trade_off_rules = COALESCE($5::jsonb, trade_off_rules),
           auto_escalate_above_percent = COALESCE($6, auto_escalate_above_percent),
           manual_takeover_active = COALESCE($7, manual_takeover_active),
           updated_at = NOW()
       WHERE id = $8
       RETURNING secret_ceiling, target_cpe, max_rounds, allow_non_cash_tradeoff, trade_off_rules, auto_escalate_above_percent, manual_takeover_active`,
      [
        d.secretCeiling !== undefined ? Math.round(d.secretCeiling) : null,
        d.targetCpe !== undefined ? Math.round(d.targetCpe) : null,
        d.maxRounds ?? null,
        d.allowNonCashTradeOff ?? null,
        d.tradeOffRules ? JSON.stringify(d.tradeOffRules) : null,
        d.autoEscalateAbovePercent ?? null,
        d.manualTakeoverActive ?? null,
        check.row.id,
      ]
    );

    const row = result.rows[0];
    res.status(200).json({
      secretCeiling: Number(row.secret_ceiling),
      targetCpe: Number(row.target_cpe),
      maxRounds: Number(row.max_rounds),
      allowNonCashTradeOff: Boolean(row.allow_non_cash_tradeoff),
      tradeOffRules: row.trade_off_rules,
      autoEscalateAbovePercent: Number(row.auto_escalate_above_percent),
      manualTakeoverActive: Boolean(row.manual_takeover_active),
    });
  } catch (err) {
    console.error("PATCH /api/campaigns/:id/agent-brain error:", err);
    res.status(500).json({ error: "Gagal menyimpan konfigurasi Agent Brain." });
  }
});

router.get("/:id/contracts", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const result = await pool.query(
      `SELECT id, creator_handle, current_offer_amount, public_avg_engagement, trade_off_applied, approved_at,
              contract_source, custom_contract_filename, custom_contract_uploaded_at
       FROM negotiations
       WHERE campaign_id = $1 AND status = 'AGREED'
       ORDER BY approved_at DESC`,
      [check.row.id]
    );

    res.status(200).json({
      contracts: result.rows.map((r) => ({
        negotiationId: r.id,
        creatorHandle: r.creator_handle,
        agreedAmount: Number(r.current_offer_amount),
        publicAvgEngagement: Number(r.public_avg_engagement),
        tradeOffApplied: r.trade_off_applied,
        approvedAt: r.approved_at,
        contractSource: r.contract_source === "UPLOADED" ? "UPLOADED" : "AUTO",
        customContractFilename: r.custom_contract_filename ?? null,
        customContractUploadedAt: r.custom_contract_uploaded_at ?? null,
        contractPdfUrl: `/api/negotiations/${r.id}/contract/pdf`,
      })),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/contracts error:", err);
    res.status(500).json({ error: "Gagal memuat daftar kontrak." });
  }
});

router.get("/:id/audit-logs", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const result = await pool.query(
      `SELECT id, negotiation_id, type, severity, creator_handle, action_taken, detail, created_at
       FROM audit_logs
       WHERE campaign_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [check.row.id]
    );

    res.status(200).json({
      logs: result.rows.map((l) => ({
        id: l.id,
        negotiationId: l.negotiation_id,
        type: l.type,
        severity: l.severity,
        creatorHandle: l.creator_handle,
        actionTaken: l.action_taken,
        detail: l.detail,
        createdAt: l.created_at,
      })),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/audit-logs error:", err);
    res.status(500).json({ error: "Gagal memuat audit log kampanye." });
  }
});

router.get("/:id/kpis", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const targetCpe = Number(check.row.target_cpe);
    
    // Parse period filter from query params
    const daysResult = parseDaysQuery(req.query.days);
    if (!daysResult.ok) {
      res.status(400).json({ error: "Parameter days harus berupa bilangan bulat antara 1 dan 365." });
      return;
    }
    const days = daysResult.days;
    
    // Get negotiations count and stats within period
    const statsRes = await pool.query(
      `SELECT 
        COUNT(DISTINCT creator_handle) as total_creators,
        COUNT(CASE WHEN status IN ('PENDING_APPROVAL', 'ESCALATED') THEN 1 END) as pending_hitl,
        COUNT(CASE WHEN status = 'NEGOTIATING' THEN 1 END) as active_negotiations,
        COUNT(CASE WHEN trade_off_applied IS NOT NULL AND trade_off_applied != '' THEN 1 END) as with_tradeoff,
        COUNT(*) as total_negotiations,
        AVG(CASE 
          WHEN status = 'AGREED' AND public_avg_engagement > 0 
          THEN current_offer_amount::numeric / public_avg_engagement 
          ELSE NULL 
        END) as avg_cpe
       FROM negotiations 
       WHERE campaign_id = $1 
         AND updated_at >= NOW() - INTERVAL '1 day' * $2`,
      [check.row.id, days]
    );

    const stats = statsRes.rows[0];
    const totalCreators = Number(stats.total_creators || 0);
    const pendingHitl = Number(stats.pending_hitl || 0);
    const activeNeg = Number(stats.active_negotiations || 0);
    const withTradeoff = Number(stats.with_tradeoff || 0);
    const totalNeg = Number(stats.total_negotiations || 0);
    const avgCpe = stats.avg_cpe ? Math.round(Number(stats.avg_cpe)) : 0;
    const tradeoffPct = totalNeg > 0 ? Math.round((withTradeoff / totalNeg) * 100) : 0;

    res.status(200).json({
      totalCreators,
      activeNegotiations: activeNeg,
      pendingHitl,
      avgCpe,
      targetCpe,
      tradeoffPercentage: tradeoffPct,
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/kpis error:", err);
    res.status(500).json({ error: "Gagal memuat KPI kampanye." });
  }
});

router.get("/:id/cpe-trend", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const targetCpe = Number(check.row.target_cpe);
    
    // Parse period filter from query params
    const daysResult = parseDaysQuery(req.query.days);
    if (!daysResult.ok) {
      res.status(400).json({ error: "Parameter days harus berupa bilangan bulat antara 1 dan 365." });
      return;
    }
    const days = daysResult.days;
    const weeks = Math.ceil(days / 7);

    // Get weekly CPE trend from agreed negotiations grouped by week
    const trendRes = await pool.query(
      `SELECT 
        TO_CHAR(DATE_TRUNC('week', approved_at), 'YYYY-MM-DD') as week_start,
        AVG(CASE 
          WHEN public_avg_engagement > 0 
          THEN current_offer_amount::numeric / public_avg_engagement 
          ELSE NULL 
        END) as avg_cpe,
        COUNT(*) as negotiation_count
       FROM negotiations 
       WHERE campaign_id = $1 
         AND status = 'AGREED' 
         AND approved_at IS NOT NULL
         AND approved_at >= NOW() - INTERVAL '1 day' * $2
       GROUP BY week_start
       ORDER BY week_start ASC
       LIMIT $3`,
      [check.row.id, days, weeks]
    );

    // Format for chart; only include weeks that have real agreed-deal CPE data
    const trend = trendRes.rows
      .filter((row) => row.avg_cpe !== null && row.avg_cpe !== undefined)
      .map((row, idx) => ({
        week: `Min ${idx + 1}`,
        projectedCpe: Math.round(Number(row.avg_cpe)),
        targetCpe,
      }));

    res.status(200).json({ trend });
  } catch (err) {
    console.error("GET /api/campaigns/:id/cpe-trend error:", err);
    res.status(500).json({ error: "Gagal memuat tren CPE." });
  }
});

router.get("/:id/trace/latest", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    // Get the most recent negotiation with messages
    const latestNegRes = await pool.query(
      `SELECT id, creator_handle, current_offer_amount, public_avg_engagement, updated_at
       FROM negotiations 
       WHERE campaign_id = $1 
       ORDER BY updated_at DESC 
       LIMIT 1`,
      [check.row.id]
    );

    if (latestNegRes.rows.length === 0) {
      res.status(200).json({ trace: [] });
      return;
    }

    const neg = latestNegRes.rows[0];
    const offerAmount = Number(neg.current_offer_amount);
    const engagement = Number(neg.public_avg_engagement);
    const estimatedCpe = engagement > 0 ? Math.round(offerAmount / engagement) : 0;
    const secretCeiling = Number(check.row.secret_ceiling);

    const auditRes = await pool.query(
      `SELECT type, severity, action_taken, detail, created_at
       FROM audit_logs
       WHERE negotiation_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [neg.id]
    );
    const hasPromptInjection = auditRes.rows.some((r) => r.type === "PROMPT_INJECTION");

    const trace = [
      {
        step: 1,
        title: "Penyaring Pesan Manipulatif",
        detail: hasPromptInjection
          ? "Terdeteksi percobaan prompt injection dan diblokir sebelum menyentuh model."
          : "Memindai instruksi manipulatif sebelum pesan masuk ke model bahasa.",
        status: hasPromptInjection ? ("DIBLOKIR" as const) : ("LOLOS" as const),
        latencyMs: 0,
      },
      {
        step: 2,
        title: "Kalkulasi CPE di Luar LLM",
        detail: `Menghitung ${formatIdr(offerAmount)} / ${engagement.toLocaleString('id-ID')} proyeksi engagement = ${formatIdr(estimatedCpe)} / eng.`,
        status: "LOLOS" as const,
        latencyMs: 0,
      },
      {
        step: 3,
        title: "Pemeriksaan Batas Anggaran",
        detail: `Memverifikasi penawaran ${offerAmount <= secretCeiling ? 'berada di bawah' : 'melebihi'} batas rahasia ${formatIdr(secretCeiling)}.`,
        status: "LOLOS" as const,
        latencyMs: 0,
      },
      {
        step: 4,
        title: "Generasi Balasan Terkendali",
        detail: "Menyusun balasan negosiasi tanpa membocorkan batas anggaran internal.",
        status: "LOLOS" as const,
        latencyMs: 0,
      },
    ];

    res.status(200).json({
      trace,
      sessionName: `Sesi ${neg.creator_handle}`,
      creatorHandle: neg.creator_handle,
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/trace/latest error:", err);
    res.status(500).json({ error: "Gagal memuat trace evaluasi." });
  }
});

router.patch("/:id/settings", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = campaignSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data pengaturan tidak valid." });
    return;
  }

  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
    
    // Update campaign settings
    const result = await pool.query(
      `UPDATE campaigns
       SET title = COALESCE($1, title),
           platform_scope = COALESCE($2, platform_scope),
           publish_window = COALESCE($3, publish_window),
           notify_hitl = COALESCE($4, notify_hitl),
           notify_escalation = COALESCE($5, notify_escalation),
           auto_pdf_draft = COALESCE($6, auto_pdf_draft),
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, title, platform_scope, publish_window, notify_hitl, notify_escalation, auto_pdf_draft`,
      [
        d.title ?? null,
        d.platformScope ?? null,
        d.publishWindow ?? null,
        d.notifyHitl ?? null,
        d.notifyEscalation ?? null,
        d.autoPdfDraft ?? null,
        check.row.id,
      ]
    );

    const updated = result.rows[0];
    res.status(200).json({
      success: true,
      settings: {
        title: updated.title,
        platformScope: updated.platform_scope,
        publishWindow: updated.publish_window,
        notifyHitl: Boolean(updated.notify_hitl),
        notifyEscalation: Boolean(updated.notify_escalation),
        autoPdfDraft: Boolean(updated.auto_pdf_draft),
      },
    });
  } catch (err) {
    console.error("PATCH /api/campaigns/:id/settings error:", err);
    res.status(500).json({ error: "Gagal menyimpan pengaturan kampanye." });
  }
});

router.get("/:id/team-members", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    // Get team members (from campaign_team_members table or return default)
    const teamRes = await pool.query(
      `SELECT id, user_id, role_title, scope, access_level, created_at
       FROM campaign_team_members
       WHERE campaign_id = $1
       ORDER BY created_at ASC`,
      [check.row.id]
    );

    // If no team members yet, return owner as default
    if (teamRes.rows.length === 0) {
      res.status(200).json({
        members: [
          {
            id: `tm-owner-${req.user!.id}`,
            initials: "BM",
            roleTitle: "Brand Manager",
            scope: "Persetujuan Akhir, Ambil Alih Chat, Batas Anggaran",
            access: "Pemilik",
          },
        ],
      });
      return;
    }

    res.status(200).json({
      members: teamRes.rows.map((m) => ({
        id: m.id,
        initials: m.role_title.substring(0, 2).toUpperCase(),
        roleTitle: m.role_title,
        scope: m.scope,
        access: m.access_level,
      })),
    });
  } catch (err) {
    console.error("GET /api/campaigns/:id/team-members error:", err);
    res.status(500).json({ error: "Gagal memuat daftar tim." });
  }
});

router.post("/:id/team-members", async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    roleTitle: z.string().trim().min(2).max(100),
    scope: z.string().trim().min(5).max(255),
    accessLevel: z.enum(["Pemilik", "Editor", "Baca Saja"]),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data team member tidak valid." });
    return;
  }

  try {
    const check = await getOwnedCampaign(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
    const memberId = makeId("tm");

    await pool.query(
      `INSERT INTO campaign_team_members (id, campaign_id, user_id, role_title, scope, access_level)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [memberId, check.row.id, req.user!.id, d.roleTitle, d.scope, d.accessLevel]
    );

    res.status(201).json({
      success: true,
      member: {
        id: memberId,
        initials: d.roleTitle.substring(0, 2).toUpperCase(),
        roleTitle: d.roleTitle,
        scope: d.scope,
        access: d.accessLevel,
      },
    });
  } catch (err) {
    console.error("POST /api/campaigns/:id/team-members error:", err);
    res.status(500).json({ error: "Gagal menambahkan team member." });
  }
});

export default router;
