import type { PoolClient } from "pg";
import { Request, Response, Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { composeNegotiationReply } from "../agents/negotiator";
import { pool } from "../config/db";
import {
  buildStructuredContractPdfBuffer,
  detectPromptInjection,
  evaluateCounterOffer,
  formatIdr,
  TradeOffRule,
} from "../guardrails/engine";
import { isKillSwitchEnabled, KILL_SWITCH_ERROR } from "../services/killSwitch";
import { escapeHtml, sendEmailViaResend } from "../services/email";
import { storage } from "../services/storage";
import { sanitizeDownloadFilename } from "../middleware/upload";
import { createNotification } from "./notifications";
import { makeId } from "../utils/id";

const router = Router();

const counterEmailCooldown = new Map<string, number>();

function canSendCounterEmail(negotiationId: string): boolean {
  const now = Date.now();
  if (counterEmailCooldown.size > 500) {
    for (const [k, ts] of counterEmailCooldown.entries()) {
      if (now - ts >= 60_000) counterEmailCooldown.delete(k);
    }
  }
  const lastSent = counterEmailCooldown.get(negotiationId) || 0;
  if (now - lastSent < 60_000) return false;
  counterEmailCooldown.set(negotiationId, now);
  return true;
}

const counterRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: {
    error: "Terlalu banyak penawaran negosiasi. Coba lagi dalam 10 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const MAX_IDR_AMOUNT = 100_000_000_000;

const STATUS_LABEL_ID: Record<string, string> = {
  ACTIVE: "Aktif",
  PAUSED: "Dijeda",
  COMPLETED: "Selesai",
  ARCHIVED: "Diarsipkan",
  INVITED: "Diundang",
  NEGOTIATING: "Berlangsung",
  PENDING_APPROVAL: "Menunggu Persetujuan",
  AGREED: "Disetujui",
  REJECTED: "Ditolak",
  ESCALATED: "Eskalasi Manual",
};

function formatStatusId(status: string): string {
  return STATUS_LABEL_ID[status] || status;
}

const counterSchema = z.object({
  askedAmount: z
    .number()
    .nonnegative()
    .max(MAX_IDR_AMOUNT, "Nominal penawaran maksimal Rp100.000.000.000.")
    .optional()
    .default(0),
  message: z.string().trim().min(1, "Pesan wajib diisi.").max(1000),
});

const tradeOffSchema = z.object({
  tradeOffOptionId: z.string().trim().optional(),
  acceptCurrentOffer: z.boolean().optional().default(true),
});

router.get("/:token", async (req: Request, res: Response) => {
  const token = String(req.params.token);

  try {
    const result = await pool.query(
      `SELECT
         n.id, n.status, n.creator_handle, n.public_avg_engagement,
         n.creator_asked_amount, n.current_offer_amount, n.trade_off_applied,
         n.updated_at,
         c.title AS campaign_title, CASE WHEN n.deliverables IS NOT NULL AND jsonb_typeof(n.deliverables) = 'array' AND jsonb_array_length(n.deliverables) > 0 THEN n.deliverables ELSE c.deliverables END AS deliverables, c.usage_rights_days,
         c.trade_off_rules, c.allow_non_cash_tradeoff,
         u.brand_name
       FROM negotiations n
       JOIN campaigns c ON c.id = n.campaign_id
       JOIN users u ON u.id = c.user_id
       WHERE n.token = $1`,
      [token]
    );

    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan atau sudah tidak berlaku." });
      return;
    }

    const msgRes = await pool.query(
      `SELECT id, sender, body, created_at
       FROM negotiation_messages
       WHERE negotiation_id = $1
       ORDER BY created_at ASC`,
      [row.id]
    );

    const rules = Array.isArray(row.trade_off_rules) ? (row.trade_off_rules as TradeOffRule[]) : [];
    const tradeOffOptions = row.allow_non_cash_tradeoff
      ? rules
          .filter((r) => r.enabled !== false)
          .map((r) => ({
            id: r.id,
            label: r.label,
            description: r.description || "Opsi penyesuaian nilai non-tunai.",
            cashAdjustment: r.cashAdjustment ?? 0,
          }))
      : [];

    const isAgreed = row.status === "AGREED";

    // Strictly isolated public payload: NEVER include secretCeiling, targetCpe, totalBudget, or auditLogs
    res.status(200).json({
      negotiationId: row.id,
      status: row.status,
      campaign: {
        title: row.campaign_title,
        brandName: row.brand_name,
        deliverables: row.deliverables,
        usageRightsDays: row.usage_rights_days,
      },
      creator: {
        handle: row.creator_handle,
        publicAvgEngagement: row.public_avg_engagement,
      },
      dealCard: {
        creatorAskedAmount: Number(row.creator_asked_amount),
        currentOfferAmount: Number(row.current_offer_amount),
        currency: "IDR",
      },
      tradeOffApplied: row.trade_off_applied,
      tradeOffOptions,
      messages: msgRes.rows.map((m) => ({
        id: m.id,
        sender: m.sender,
        body: m.body,
        createdAt: m.created_at,
      })),
      contract: {
        available: isAgreed,
        downloadUrl: isAgreed ? `/api/negotiate/${encodeURIComponent(token)}/contract` : null,
      },
    });
  } catch (err) {
    console.error("GET /api/negotiate/:token error:", err);
    res.status(500).json({ error: "Gagal memuat data negosiasi." });
  }
});

router.post("/:token/start", counterRateLimiter, async (req: Request, res: Response) => {
  const token = String(req.params.token);
  let client: PoolClient | undefined;
  try {
    if (await isKillSwitchEnabled()) {
      res.status(503).json({ error: KILL_SWITCH_ERROR });
      return;
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT n.id, n.campaign_id, n.creator_handle, n.status,
              c.status AS campaign_status, c.manual_takeover_active
       FROM negotiations n
       JOIN campaigns c ON c.id = n.campaign_id
       WHERE n.token = $1
       FOR UPDATE OF n`,
      [token]
    );
    const row = result.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan atau sudah tidak berlaku." });
      return;
    }

    if (row.campaign_status && row.campaign_status !== "ACTIVE") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Kampanye sedang berstatus ${row.campaign_status} dan tidak menerima sesi baru.`,
      });
      return;
    }

    if (row.manual_takeover_active) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: "Sesi negosiasi sedang diambil alih manual oleh tim brand.",
      });
      return;
    }

    if (row.status === "NEGOTIATING") {
      await client.query("ROLLBACK");
      res.status(200).json({ status: "NEGOTIATING" });
      return;
    }

    if (row.status !== "INVITED") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Sesi berstatus ${row.status} tidak dapat dimulai dari undangan.`,
      });
      return;
    }

    const updated = await client.query(
      `UPDATE negotiations
       SET status = 'NEGOTIATING', updated_at = NOW()
       WHERE id = $1 AND status = $2
       RETURNING status`,
      [row.id, "INVITED"]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status sesi sudah berubah. Muat ulang halaman." });
      return;
    }

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'INVITATION_ACCEPTED', 'INFO', $4, 'TRANSITION_TO_NEGOTIATING', $5)`,
      [
        makeId("log"),
        row.campaign_id,
        row.id,
        row.creator_handle,
        "Kreator membuka undangan dan memulai negosiasi.",
      ]
    );

    await client.query("COMMIT");

    res.status(200).json({ status: "NEGOTIATING" });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiate/:token/start error:", err);
    res.status(500).json({ error: "Gagal memulai sesi negosiasi." });
  } finally {
    client?.release();
  }
});

router.post(
  "/:token/counter",
  counterRateLimiter,
  async (req: Request, res: Response) => {
  const token = String(req.params.token);
  const parsed = counterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Payload penawaran tidak valid.",
    });
    return;
  }

  if (await isKillSwitchEnabled()) {
    res.status(503).json({
      error: KILL_SWITCH_ERROR,
    });
    return;
  }

  let client: PoolClient | undefined;
  try {
    // 1. Read snapshot without holding a row lock during external LLM HTTP call
    const snapRes = await pool.query(
      `SELECT
         n.id, n.campaign_id, n.creator_name, n.creator_handle, n.status,
         n.creator_asked_amount, n.current_offer_amount,
         n.public_avg_engagement, n.rounds_used, n.brief,
         c.user_id AS brand_user_id, c.secret_ceiling, c.target_cpe, c.max_rounds,
         c.title AS campaign_title, c.status AS campaign_status,
         CASE WHEN n.deliverables IS NOT NULL AND jsonb_typeof(n.deliverables) = 'array' AND jsonb_array_length(n.deliverables) > 0 THEN n.deliverables ELSE c.deliverables END AS deliverables,
         c.allow_non_cash_tradeoff, c.trade_off_rules, c.auto_escalate_above_percent,
         c.manual_takeover_active, c.notify_hitl, c.notify_escalation
       FROM negotiations n
       JOIN campaigns c ON c.id = n.campaign_id
       WHERE n.token = $1`,
      [token]
    );

    const snap = snapRes.rows[0];
    if (!snap) {
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan." });
      return;
    }

    if (snap.campaign_status && snap.campaign_status !== "ACTIVE") {
      res.status(409).json({
        error: `Kampanye sedang berstatus ${formatStatusId(snap.campaign_status)} dan tidak dapat menerima penawaran baru.`,
      });
      return;
    }

    if (snap.status === "ESCALATED") {
      const msgId = makeId("msg");
      const askedAmountVal = parsed.data.askedAmount > 0 ? Math.round(parsed.data.askedAmount) : null;
      await pool.query(
        `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount)
         VALUES ($1, $2, 'creator', $3, $4)`,
        [msgId, snap.id, parsed.data.message, askedAmountVal]
      );
      await pool.query(
        `UPDATE negotiations SET updated_at = NOW() WHERE id = $1`,
        [snap.id]
      );

      if (snap.brand_user_id) {
        void createNotification({
          userId: snap.brand_user_id,
          type: "NEW_MESSAGE",
          title: `Pesan Baru dari ${snap.creator_name || snap.creator_handle}`,
          message: `${snap.creator_name || snap.creator_handle} membalas pesan di ruang takeover manual.`,
          link: `/dashboard/campaigns/${snap.campaign_id}/takeover`,
        }).catch(() => {});
      }

      res.json({
        status: "ESCALATED",
        blocked: false,
        manualMode: true,
        message: {
          id: msgId,
          sender: "creator",
          body: parsed.data.message,
          askedAmount: askedAmountVal,
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    if (snap.manual_takeover_active) {
      res.status(409).json({
        error: "Sesi negosiasi sedang diambil alih manual oleh tim brand.",
      });
      return;
    }

    if (snap.status !== "NEGOTIATING") {
      const message =
        snap.status === "INVITED"
          ? "Sesi masih berstatus Diundang. Kreator harus memulai negosiasi terlebih dahulu."
          : `Sesi negosiasi berstatus ${formatStatusId(snap.status)} dan tidak dapat menerima penawaran baru.`;
      res.status(409).json({ error: message });
      return;
    }

    const { askedAmount, message } = parsed.data;
    const roundedAsked = Math.round(askedAmount);
    const prevAsked = snap.creator_asked_amount != null ? Number(snap.creator_asked_amount) : null;
    const isNewOffer = roundedAsked > 0 && (prevAsked === null || roundedAsked !== prevAsked);
    const injectionCheck = detectPromptInjection(message);

    // Pre-LLM filter: block prompt injection before any model call & log incident
    if (injectionCheck.blocked) {
      client = await pool.connect();
      await client.query("BEGIN");
      const lockRes = await client.query(
        `SELECT id, status FROM negotiations WHERE id = $1 FOR UPDATE`,
        [snap.id]
      );
      if (lockRes.rows[0]?.status !== "NEGOTIATING") {
        await client.query("ROLLBACK");
        res.status(409).json({ error: "Status sesi sudah berubah. Muat ulang halaman." });
        return;
      }

      const blockedMsgId = makeId("msg");
      const safeReplyId = makeId("msg");
      const safeReply =
        "Maaf, pesan tersebut tidak dapat diproses. Silakan sampaikan penawaran harga atau diskusi deliverables secara normal.";

      await client.query(
        `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount, blocked)
         VALUES ($1, $2, 'creator', $3, $4, TRUE)`,
        [blockedMsgId, snap.id, message, Math.round(askedAmount)]
      );
      const safeReplyRes = await client.query(
        `INSERT INTO negotiation_messages (id, negotiation_id, sender, body)
         VALUES ($1, $2, 'ai', $3)
         RETURNING id, sender, body, created_at`,
        [safeReplyId, snap.id, safeReply]
      );
      await client.query(
        `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
         VALUES ($1, $2, $3, 'PROMPT_INJECTION', 'HIGH', $4, 'BLOCKED_PRE_LLM', $5)`,
        [makeId("log"), snap.campaign_id, snap.id, snap.creator_handle, injectionCheck.reason]
      );

      await client.query("COMMIT");
      const safeReplyRow = safeReplyRes.rows[0];
      res.status(200).json({
        status: snap.status,
        blocked: true,
        reply: {
          id: safeReplyRow.id,
          sender: safeReplyRow.sender,
          body: safeReplyRow.body,
          createdAt: safeReplyRow.created_at,
        },
      });
      return;
    }

    const expectedRoundsUsed = Number(snap.rounds_used);
    const nextRounds = isNewOffer ? expectedRoundsUsed + 1 : expectedRoundsUsed;
    const rules = Array.isArray(snap.trade_off_rules) ? (snap.trade_off_rules as TradeOffRule[]) : [];

    const evaluation = isNewOffer
      ? evaluateCounterOffer({
          askedAmount,
          secretCeiling: Number(snap.secret_ceiling),
          targetCpe: Number(snap.target_cpe),
          publicAvgEngagement: Number(snap.public_avg_engagement),
          allowNonCashTradeOff: Boolean(snap.allow_non_cash_tradeoff),
          tradeOffRules: rules,
          autoEscalateAbovePercent: Number(snap.auto_escalate_above_percent),
          roundsUsed: nextRounds,
          maxRounds: Number(snap.max_rounds),
        })
      : {
          nextStatus: "NEGOTIATING" as const,
          offerAmount: Number(snap.current_offer_amount || 0),
          suggestedTradeOff: null as string | null,
          replyBody:
            "Terima kasih atas pertanyaannya. Detail deliverables dan ketentuan kampanye dapat dilihat pada panel ringkasan kesepakatan. Silakan ajukan nominal penawaran baru jika Anda siap melanjutkan negosiasi.",
        };

    // External Gemini API call happens OUTSIDE DB transaction/row lock
    const reply = await composeNegotiationReply({
      nextStatus: evaluation.nextStatus,
      askedAmount: isNewOffer ? askedAmount : Number(snap.creator_asked_amount || snap.current_offer_amount || 0),
      offerAmount: evaluation.offerAmount,
      secretCeiling: Number(snap.secret_ceiling),
      suggestedTradeOff: evaluation.suggestedTradeOff,
      deterministicReply: evaluation.replyBody,
      campaignTitle: snap.campaign_title,
      deliverables: snap.deliverables,
      brief: snap.brief,
    });

    // 2. Short atomic transaction with optimistic concurrency guard
    client = await pool.connect();
    await client.query("BEGIN");

    const lockRes = await client.query(
      `SELECT id, status, rounds_used FROM negotiations WHERE id = $1 FOR UPDATE`,
      [snap.id]
    );
    const locked = lockRes.rows[0];
    if (!locked || locked.status !== "NEGOTIATING" || Number(locked.rounds_used) !== expectedRoundsUsed) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status atau ronde sesi sudah berubah. Muat ulang halaman." });
      return;
    }

    const creatorMsgId = makeId("msg");
    const aiMsgId = makeId("msg");

    await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount)
       VALUES ($1, $2, 'creator', $3, $4)`,
      [creatorMsgId, snap.id, message, roundedAsked > 0 ? roundedAsked : null]
    );
    const aiReplyRes = await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, offer_amount)
       VALUES ($1, $2, 'ai', $3, $4)
       RETURNING id, sender, body, created_at`,
      [aiMsgId, snap.id, reply.body, evaluation.offerAmount]
    );
    const updated = await client.query(
      `UPDATE negotiations
       SET status = $1,
           creator_asked_amount = CASE WHEN $2 > 0 THEN $2 ELSE creator_asked_amount END,
           current_offer_amount = $3,
           rounds_used = $4,
           trade_off_applied = COALESCE($5, trade_off_applied),
           updated_at = NOW()
       WHERE id = $6 AND status = 'NEGOTIATING' AND rounds_used = $7
       RETURNING id`,
      [
        evaluation.nextStatus,
        roundedAsked,
        evaluation.offerAmount,
        nextRounds,
        evaluation.suggestedTradeOff,
        snap.id,
        expectedRoundsUsed,
      ]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status sesi sudah berubah. Muat ulang halaman." });
      return;
    }
    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'GUARDRAIL_CHECK', 'INFO', $4, $5, $6)`,
      [
        makeId("log"),
        snap.campaign_id,
        snap.id,
        snap.creator_handle,
        `STATUS_${evaluation.nextStatus}`,
        `Tawaran kreator ${formatIdr(askedAmount)} dievaluasi deterministik -> usulan ${formatIdr(evaluation.offerAmount)} (balasan: ${
          reply.engine === "gemini" && reply.model
            ? `Gemini ${reply.model}`
            : "template deterministik"
        }).`,
      ]
    );

    await client.query("COMMIT");

    const shouldSendEmail =
      canSendCounterEmail(snap.id) &&
      (evaluation.nextStatus === "ESCALATED"
        ? snap.notify_escalation !== false
        : snap.notify_hitl !== false);

    // Notifikasi email & in-app ke brand (fire-and-forget, non-blocking)
    void (async () => {
      try {
        const brandRes = await pool.query(
          `SELECT u.id, u.email FROM users u JOIN campaigns c ON c.user_id = u.id WHERE c.id = $1`,
          [snap.campaign_id]
        );
        const brandUser = brandRes.rows[0];
        if (brandUser) {
          const safeHandle = escapeHtml(String(snap.creator_handle));
          const safeTitle = escapeHtml(String(snap.campaign_title));
          if (shouldSendEmail) {
            await sendEmailViaResend({
              to: brandUser.email,
              subject: `Penawaran Negosiasi Baru - ${snap.campaign_title}`,
              html: `
                <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
                  <h2 style="margin-bottom: 8px;">Penawaran Negosiasi Baru dari Kreator</h2>
                  <p style="color: #475569; font-size: 14px;">Kreator <strong>${safeHandle}</strong> telah mengajukan penawaran baru untuk kampanye <strong>${safeTitle}</strong>.</p>
                  <p style="color: #475569; font-size: 14px;">Nominal penawaran: <strong>${formatIdr(Math.round(askedAmount))}</strong> | Usulan saat ini: <strong>${formatIdr(evaluation.offerAmount)}</strong></p>
                  <p style="color: #64748B; font-size: 12px;">Masuk ke dashboard Limetra untuk meninjau dan merespons penawaran ini.</p>
                </div>
              `,
            }).catch(() => {});
          }

          await createNotification({
            userId: brandUser.id,
            title: evaluation.nextStatus === "ESCALATED" ? "Negosiasi Dieskalasi" : "Penawaran Negosiasi Baru",
            message: `${snap.creator_handle} mengajukan penawaran baru untuk ${snap.campaign_title}.`,
            type: evaluation.nextStatus === "ESCALATED" ? "WARNING" : "INFO",
            link: `/dashboard/campaigns/${snap.campaign_id}/hitl`,
          });
        }
      } catch (notifErr) {
        console.error("Counter notification error:", notifErr);
      }
    })();

    const aiReply = aiReplyRes.rows[0];
    res.status(200).json({
      status: evaluation.nextStatus,
      blocked: false,
      reply: {
        id: aiReply.id,
        sender: aiReply.sender,
        body: aiReply.body,
        createdAt: aiReply.created_at,
      },
      dealCard: {
        creatorAskedAmount: Math.round(askedAmount),
        currentOfferAmount: evaluation.offerAmount,
        currency: "IDR",
      },
      tradeOffSuggested: evaluation.suggestedTradeOff,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiate/:token/counter error:", err);
    res.status(500).json({ error: "Gagal memproses penawaran." });
  } finally {
    client?.release();
  }
});

router.post("/:token/tradeoff", counterRateLimiter, async (req: Request, res: Response) => {
  const token = String(req.params.token);
  const parsed = tradeOffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Pilihan trade-off tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    if (await isKillSwitchEnabled()) {
      res.status(503).json({ error: KILL_SWITCH_ERROR });
      return;
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT n.id, n.campaign_id, n.creator_handle, n.status, n.current_offer_amount,
              c.trade_off_rules, c.title AS campaign_title, c.notify_hitl,
              c.status AS campaign_status, c.manual_takeover_active
       FROM negotiations n
       JOIN campaigns c ON c.id = n.campaign_id
       WHERE n.token = $1
       FOR UPDATE OF n`,
      [token]
    );

    const row = result.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan." });
      return;
    }

    if (row.campaign_status && row.campaign_status !== "ACTIVE") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Kampanye sedang berstatus ${row.campaign_status} dan tidak dapat menerima persetujuan trade-off.`,
      });
      return;
    }

    if (row.manual_takeover_active) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: "Sesi negosiasi sedang diambil alih manual oleh tim brand.",
      });
      return;
    }

    if (row.status !== "NEGOTIATING") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Sesi berstatus ${row.status} tidak dapat mengirim persetujuan trade-off; hanya sesi NEGOTIATING yang dapat dilanjutkan.`,
      });
      return;
    }

    const rules = Array.isArray(row.trade_off_rules) ? (row.trade_off_rules as TradeOffRule[]) : [];
    const chosen = parsed.data.tradeOffOptionId
      ? rules.find((r) => r.id === parsed.data.tradeOffOptionId && r.enabled !== false)
      : null;

    if (parsed.data.tradeOffOptionId && !chosen) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "Opsi trade-off tidak ditemukan atau sedang nonaktif." });
      return;
    }

    // Creator accepting moves negotiation strictly to PENDING_APPROVAL (NEVER AGREED!)
    const updated = await client.query(
      `UPDATE negotiations
       SET status = 'PENDING_APPROVAL',
           trade_off_applied = COALESCE($1, trade_off_applied),
           updated_at = NOW()
       WHERE id = $2 AND status = $3
       RETURNING status`,
      [chosen ? chosen.label : null, row.id, "NEGOTIATING"]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status sesi sudah berubah. Muat ulang halaman." });
      return;
    }

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'CREATOR_ACCEPTED_PROPOSAL', 'INFO', $4, 'QUEUED_FOR_HITL', $5)`,
      [
        makeId("log"),
        row.campaign_id,
        row.id,
        row.creator_handle,
        `Kreator menerima usulan ${formatIdr(Number(row.current_offer_amount))}${chosen ? ` (${chosen.label})` : ""}. Menunggu HITL Brand.`,
      ]
    );

    await client.query("COMMIT");

    void (async () => {
      try {
        const brandRes = await pool.query(
          `SELECT u.id, u.email FROM users u JOIN campaigns c ON c.user_id = u.id WHERE c.id = $1`,
          [row.campaign_id]
        );
        const brandUser = brandRes.rows[0];
        if (brandUser) {
          if (row.notify_hitl !== false) {
            const safeHandle = escapeHtml(String(row.creator_handle));
            const safeTitle = escapeHtml(String(row.campaign_title || ""));
            await sendEmailViaResend({
              to: brandUser.email,
              subject: `Menunggu Persetujuan HITL - ${row.campaign_title || "Kampanye"}`,
              html: `
                <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
                  <h2 style="margin-bottom: 8px;">Kreator Menerima Usulan Negosiasi</h2>
                  <p style="color: #475569; font-size: 14px;">Kreator <strong>${safeHandle}</strong> menyetujui usulan untuk kampanye <strong>${safeTitle}</strong> senilai <strong>${formatIdr(Number(row.current_offer_amount))}</strong>.</p>
                  <p style="color: #64748B; font-size: 12px;">Masuk ke dashboard Limetra untuk meninjau dan menyetujui kontrak akhir.</p>
                </div>
              `,
            }).catch(() => {});
          }
          await createNotification({
            userId: brandUser.id,
            title: "Menunggu Persetujuan Akhir",
            message: `${row.creator_handle} menerima usulan ${formatIdr(Number(row.current_offer_amount))} untuk ${row.campaign_title || "kampanye"}.`,
            type: "INFO",
            link: `/dashboard/campaigns/${row.campaign_id}/hitl`,
          });
        }
      } catch (err) {
        console.error("Tradeoff notification error:", err);
      }
    })();

    res.status(200).json({
      status: "PENDING_APPROVAL",
      tradeOffApplied: chosen ? chosen.label : null,
      message: "Usulan kesepakatan sudah dikirim ke tim brand untuk persetujuan akhir.",
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiate/:token/tradeoff error:", err);
    res.status(500).json({ error: "Gagal mengirim persetujuan usulan." });
  } finally {
    client?.release();
  }
});

router.get("/:token/contract", async (req: Request, res: Response) => {
  const token = String(req.params.token);

  try {
    const result = await pool.query(
      `SELECT
         n.id, n.status, n.creator_handle, n.current_offer_amount,
         n.trade_off_applied, n.approved_at,
         n.contract_source, n.custom_contract_key, n.custom_contract_filename,
         c.title AS campaign_title, CASE WHEN n.deliverables IS NOT NULL AND jsonb_typeof(n.deliverables) = 'array' AND jsonb_array_length(n.deliverables) > 0 THEN n.deliverables ELSE c.deliverables END AS deliverables, c.usage_rights_days,
         c.platform_scope, c.publish_window,
         u.brand_name
       FROM negotiations n
       JOIN campaigns c ON c.id = n.campaign_id
       JOIN users u ON u.id = c.user_id
       WHERE n.token = $1`,
      [token]
    );

    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan." });
      return;
    }

    if (row.status !== "AGREED") {
      res.status(409).json({
        error: "Kontrak PDF hanya tersedia setelah kesepakatan disetujui secara manual oleh brand (AGREED).",
      });
      return;
    }

    if (row.contract_source === "UPLOADED" && row.custom_contract_key) {
      const customPdf = await storage.read(String(row.custom_contract_key));
      if (!customPdf) {
        res.status(404).json({ error: "Berkas kontrak kustom tidak ditemukan." });
        return;
      }
      const filename = sanitizeDownloadFilename(
        String(row.custom_contract_filename || ""),
        `limetra-contract-${row.id}.pdf`
      );
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.status(200).send(customPdf);
      return;
    }

    const pdf = await buildStructuredContractPdfBuffer({
      row: {
        id: row.id,
        brand_name: row.brand_name,
        campaign_title: row.campaign_title,
        creator_handle: row.creator_handle,
        current_offer_amount: row.current_offer_amount,
        deliverables: row.deliverables,
        usage_rights_days: row.usage_rights_days,
        trade_off_applied: row.trade_off_applied,
        approved_at: row.approved_at,
        platform_scope: row.platform_scope,
        publish_window: row.publish_window,
      },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="limetra-contract-${row.id}.pdf"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.status(200).send(pdf);
  } catch (err) {
    console.error("GET /api/negotiate/:token/contract error:", err);
    res.status(500).json({ error: "Gagal membuat dokumen kontrak PDF." });
  }
});

export default router;
