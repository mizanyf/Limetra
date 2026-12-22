import crypto from "crypto";
import { Response, Router } from "express";
import { z } from "zod";
import { pool } from "../config/db";
import { AuthenticatedRequest, requireAuth, requireRole } from "../middleware/auth";
import { formatIdr } from "../guardrails/engine";

const router = Router();
router.use(requireAuth, requireRole("brand"));

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const createCampaignSchema = z.object({
  title: z.string().trim().min(3, "Judul kampanye minimal 3 karakter.").max(180),
  totalBudget: z.number().positive("Total budget harus lebih dari 0."),
  secretCeiling: z.number().positive("Plafon rahasia harus lebih dari 0."),
  targetCpe: z.number().positive("Target CPE harus lebih dari 0."),
  deliverables: z.array(z.string().trim().min(1)).optional().default(["1 Reels", "2 Story"]),
  usageRightsDays: z.number().int().min(0).max(365).optional().default(30),
});

const updateCampaignSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  totalBudget: z.number().positive().optional(),
  secretCeiling: z.number().positive().optional(),
  targetCpe: z.number().positive().optional(),
  deliverables: z.array(z.string().trim().min(1)).optional(),
  usageRightsDays: z.number().int().min(0).max(365).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED"]).optional(),
});

const inviteCreatorSchema = z.object({
  creatorHandle: z.string().trim().min(2, "Handle kreator wajib diisi.").max(120),
  initialAsk: z.number().nonnegative().optional().default(0),
  publicAvgEngagement: z.number().int().positive().optional().default(25000),
});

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
});

async function assertCampaignOwnership(campaignId: string, userId: number) {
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

router.post("/", async (req: AuthenticatedRequest, res: Response) => {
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
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const negRes = await pool.query(
      `SELECT id, creator_handle, token, status, public_avg_engagement,
              creator_asked_amount, current_offer_amount, rounds_used,
              trade_off_applied, approved_at, updated_at
       FROM negotiations WHERE campaign_id = $1 ORDER BY updated_at DESC`,
      [check.row.id]
    );

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";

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
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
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

router.post("/:id/negotiations", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = inviteCreatorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data undangan kreator tidak valid." });
    return;
  }

  try {
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const negId = makeId("neg");
    const token = crypto.randomBytes(18).toString("base64url");
    const handle = parsed.data.creatorHandle.startsWith("@")
      ? parsed.data.creatorHandle
      : `@${parsed.data.creatorHandle}`;
    const initialOffer = Math.round(Number(check.row.secret_ceiling) * 0.85);

    await pool.query(
      `INSERT INTO negotiations (id, campaign_id, creator_handle, token, status, public_avg_engagement, creator_asked_amount, current_offer_amount)
       VALUES ($1, $2, $3, $4, 'INVITED', $5, $6, $7)`,
      [negId, check.row.id, handle, token, parsed.data.publicAvgEngagement, Math.round(parsed.data.initialAsk), initialOffer]
    );

    await pool.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, offer_amount)
       VALUES ($1, $2, 'ai', $3, $4)`,
      [
        makeId("msg"),
        negId,
        `Halo ${handle}, kami dari ${req.user!.brandName} ingin berdiskusi untuk kampanye "${check.row.title}". Penawaran awal kami sebesar ${formatIdr(initialOffer)}.`,
        initialOffer,
      ]
    );

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.status(201).json({
      id: negId,
      status: "INVITED",
      creatorHandle: handle,
      token,
      magicLink: `${frontendUrl}/negotiate/${token}`,
    });
  } catch (err) {
    console.error("POST /api/campaigns/:id/negotiations error:", err);
    res.status(500).json({ error: "Gagal mengundang kreator." });
  }
});

router.get("/:id/hitl-queue", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const ceiling = Number(check.row.secret_ceiling);
    const targetCpe = Number(check.row.target_cpe);

    const qRes = await pool.query(
      `SELECT id, creator_handle, status, creator_asked_amount, current_offer_amount,
              public_avg_engagement, trade_off_applied, updated_at
       FROM negotiations
       WHERE campaign_id = $1 AND status IN ('PENDING_APPROVAL', 'ESCALATED')
       ORDER BY updated_at DESC`,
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
          estimatedCpe: estCpe,
          tradeOffApplied: n.trade_off_applied,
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
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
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
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const d = parsed.data;
    const result = await pool.query(
      `UPDATE campaigns
       SET secret_ceiling = COALESCE($1, secret_ceiling),
           target_cpe = COALESCE($2, target_cpe),
           max_rounds = COALESCE($3, max_rounds),
           allow_non_cash_tradeoff = COALESCE($4, allow_non_cash_tradeoff),
           trade_off_rules = COALESCE($5::jsonb, trade_off_rules),
           auto_escalate_above_percent = COALESCE($6, auto_escalate_above_percent),
           updated_at = NOW()
       WHERE id = $7
       RETURNING secret_ceiling, target_cpe, max_rounds, allow_non_cash_tradeoff, trade_off_rules, auto_escalate_above_percent`,
      [
        d.secretCeiling !== undefined ? Math.round(d.secretCeiling) : null,
        d.targetCpe !== undefined ? Math.round(d.targetCpe) : null,
        d.maxRounds ?? null,
        d.allowNonCashTradeOff ?? null,
        d.tradeOffRules ? JSON.stringify(d.tradeOffRules) : null,
        d.autoEscalateAbovePercent ?? null,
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
    });
  } catch (err) {
    console.error("PATCH /api/campaigns/:id/agent-brain error:", err);
    res.status(500).json({ error: "Gagal menyimpan konfigurasi Agent Brain." });
  }
});

router.get("/:id/contracts", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Kampanye tidak ditemukan." : "Akses ke kampanye ini ditolak." });
      return;
    }

    const result = await pool.query(
      `SELECT id, creator_handle, current_offer_amount, trade_off_applied, approved_at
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
        tradeOffApplied: r.trade_off_applied,
        approvedAt: r.approved_at,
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
    const check = await assertCampaignOwnership(String(req.params.id), req.user!.id);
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

export default router;
