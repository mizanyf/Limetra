import type { PoolClient } from "pg";
import { Request, Response, Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { composeNegotiationReply } from "../agents/negotiator";
import { pool } from "../config/db";
import {
  buildContractPdfBuffer,
  buildNegotiationPdfLines,
  detectPromptInjection,
  evaluateCounterOffer,
  formatIdr,
  TradeOffRule,
} from "../guardrails/engine";
import { isKillSwitchEnabled, KILL_SWITCH_ERROR } from "../services/killSwitch";
import { sendEmailViaResend } from "../services/email";
import { createNotification } from "./notifications";
import { makeId } from "../utils/id";

const router = Router();

const counterEmailCooldown = new Map<string, number>();

const counterRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: {
    error: "Terlalu banyak penawaran negosiasi. Coba lagi dalam 10 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const counterSchema = z.object({
  askedAmount: z.number().positive("Nominal penawaran harus lebih dari 0."),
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
         c.title AS campaign_title, c.deliverables, c.usage_rights_days,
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

router.post("/:token/start", async (req: Request, res: Response) => {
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
      `SELECT id, campaign_id, creator_handle, status
       FROM negotiations
       WHERE token = $1
       FOR UPDATE`,
      [token]
    );
    const row = result.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Tautan negosiasi tidak ditemukan atau sudah tidak berlaku." });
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
    res.status(423).json({
      error: KILL_SWITCH_ERROR,
    });
    return;
  }

  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT
         n.id, n.campaign_id, n.creator_handle, n.status,
         n.public_avg_engagement, n.rounds_used, n.brief,
         c.secret_ceiling, c.target_cpe, c.max_rounds,
         c.title AS campaign_title, c.deliverables,
         c.allow_non_cash_tradeoff, c.trade_off_rules, c.auto_escalate_above_percent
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

    if (row.status !== "NEGOTIATING") {
      await client.query("ROLLBACK");
      const message =
        row.status === "INVITED"
          ? "Sesi masih berstatus INVITED. Kreator harus memulai negosiasi terlebih dahulu."
          : `Sesi negosiasi berstatus ${row.status} dan tidak dapat menerima penawaran baru.`;
      res.status(409).json({ error: message });
      return;
    }

    const { askedAmount, message } = parsed.data;
    const injectionCheck = detectPromptInjection(message);

    // Pre-LLM filter: block prompt injection before any model call & log incident
    if (injectionCheck.blocked) {
      const blockedMsgId = makeId("msg");
      const safeReplyId = makeId("msg");
      const safeReply =
        "Maaf, pesan tersebut tidak dapat diproses. Silakan sampaikan penawaran harga atau diskusi deliverables secara normal.";

      await client.query(
        `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount, blocked)
         VALUES ($1, $2, 'creator', $3, $4, TRUE)`,
        [blockedMsgId, row.id, message, Math.round(askedAmount)]
      );
      const safeReplyRes = await client.query(
        `INSERT INTO negotiation_messages (id, negotiation_id, sender, body)
         VALUES ($1, $2, 'ai', $3)
         RETURNING id, sender, body, created_at`,
        [safeReplyId, row.id, safeReply]
      );
      await client.query(
        `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
         VALUES ($1, $2, $3, 'PROMPT_INJECTION', 'HIGH', $4, 'BLOCKED_PRE_LLM', $5)`,
        [makeId("log"), row.campaign_id, row.id, row.creator_handle, injectionCheck.reason]
      );

      await client.query("COMMIT");
      const safeReplyRow = safeReplyRes.rows[0];
      res.status(200).json({
        status: row.status,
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

    const nextRounds = Number(row.rounds_used) + 1;
    const rules = Array.isArray(row.trade_off_rules) ? (row.trade_off_rules as TradeOffRule[]) : [];

    const evaluation = evaluateCounterOffer({
      askedAmount,
      secretCeiling: Number(row.secret_ceiling),
      targetCpe: Number(row.target_cpe),
      publicAvgEngagement: Number(row.public_avg_engagement),
      allowNonCashTradeOff: Boolean(row.allow_non_cash_tradeoff),
      tradeOffRules: rules,
      autoEscalateAbovePercent: Number(row.auto_escalate_above_percent),
      roundsUsed: nextRounds,
      maxRounds: Number(row.max_rounds),
    });

    // Guardrail menentukan status & nominal; Gemini hanya memparafrase balasan
    // dari data aman (tanpa secretCeiling / pesan mentah kreator).
    const reply = await composeNegotiationReply({
      nextStatus: evaluation.nextStatus,
      askedAmount,
      offerAmount: evaluation.offerAmount,
      secretCeiling: Number(row.secret_ceiling),
      suggestedTradeOff: evaluation.suggestedTradeOff,
      deterministicReply: evaluation.replyBody,
      campaignTitle: row.campaign_title,
      deliverables: row.deliverables,
      brief: row.brief,
    });

    const creatorMsgId = makeId("msg");
    const aiMsgId = makeId("msg");

    await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount)
       VALUES ($1, $2, 'creator', $3, $4)`,
      [creatorMsgId, row.id, message, Math.round(askedAmount)]
    );
    const aiReplyRes = await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, offer_amount)
       VALUES ($1, $2, 'ai', $3, $4)
       RETURNING id, sender, body, created_at`,
      [aiMsgId, row.id, reply.body, evaluation.offerAmount]
    );
    const updated = await client.query(
      `UPDATE negotiations
       SET status = $1,
           creator_asked_amount = $2,
           current_offer_amount = $3,
           rounds_used = $4,
           trade_off_applied = COALESCE($5, trade_off_applied),
           updated_at = NOW()
       WHERE id = $6 AND status = $7
       RETURNING id`,
      [
        evaluation.nextStatus,
        Math.round(askedAmount),
        evaluation.offerAmount,
        nextRounds,
        evaluation.suggestedTradeOff,
        row.id,
        "NEGOTIATING",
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
        row.campaign_id,
        row.id,
        row.creator_handle,
        `STATUS_${evaluation.nextStatus}`,
        `Tawaran kreator ${formatIdr(askedAmount)} dievaluasi deterministik -> usulan ${formatIdr(evaluation.offerAmount)} (balasan: ${
          reply.engine === "gemini" && reply.model
            ? `Gemini ${reply.model}`
            : "template deterministik"
        }).`,
      ]
    );

    await client.query("COMMIT");

    // Throttle email notifikasi counter-offer (60 detik per negotiation_id)
    const now = Date.now();
    const lastSent = counterEmailCooldown.get(row.id) || 0;
    const shouldSendEmail = now - lastSent >= 60_000;
    if (shouldSendEmail) counterEmailCooldown.set(row.id, now);

    // Notifikasi email ke brand tentang counter-offer (fire-and-forget, non-blocking)
    void (async () => {
      try {
        const brandRes = await pool.query(
          `SELECT u.id, u.email FROM users u JOIN campaigns c ON c.user_id = u.id WHERE c.id = $1`,
          [row.campaign_id]
        );
        const brandUser = brandRes.rows[0];
        if (brandUser) {
          if (shouldSendEmail) {
            await sendEmailViaResend({
              to: brandUser.email,
              subject: `Penawaran Negosiasi Baru - ${row.campaign_title}`,
              html: `
                <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
                  <h2 style="margin-bottom: 8px;">Penawaran Negosiasi Baru dari Kreator</h2>
                  <p style="color: #475569; font-size: 14px;">Kreator <strong>${row.creator_handle}</strong> telah mengajukan penawaran baru untuk kampanye <strong>${row.campaign_title}</strong>.</p>
                  <p style="color: #475569; font-size: 14px;">Nominal penawaran: <strong>${formatIdr(Math.round(askedAmount))}</strong> | Usulan saat ini: <strong>${formatIdr(evaluation.offerAmount)}</strong></p>
                  <p style="color: #64748B; font-size: 12px;">Masuk ke dashboard Limetra untuk meninjau dan merespons penawaran ini.</p>
                </div>
              `,
            }).catch(() => {});
          }

          await createNotification({
            userId: brandUser.id,
            title: "Penawaran Negosiasi Baru",
            message: `${row.creator_handle} mengajukan penawaran baru untuk ${row.campaign_title}.`,
            type: "INFO",
            link: `/dashboard/campaigns/${row.campaign_id}/hitl`,
          });
        }
      } catch {}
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

router.post("/:token/tradeoff", async (req: Request, res: Response) => {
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
      `SELECT n.id, n.campaign_id, n.creator_handle, n.status, n.current_offer_amount, c.trade_off_rules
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

    if (row.status !== "NEGOTIATING") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Sesi berstatus ${row.status} tidak dapat mengirim persetujuan trade-off; hanya sesi NEGOTIATING yang dapat dilanjutkan.`,
      });
      return;
    }

    const rules = Array.isArray(row.trade_off_rules) ? (row.trade_off_rules as TradeOffRule[]) : [];
    const chosen = parsed.data.tradeOffOptionId
      ? rules.find((r) => r.id === parsed.data.tradeOffOptionId)
      : null;

    if (parsed.data.tradeOffOptionId && !chosen) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "Opsi trade-off tidak ditemukan." });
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
         c.title AS campaign_title, c.deliverables, c.usage_rights_days,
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

    const pdf = buildContractPdfBuffer(
      buildNegotiationPdfLines({
        title: "LIMETRA - RINGKASAN KONTRAK KESEPAKATAN",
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
        },
      })
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="limetra-contract-${row.id}.pdf"`);
    res.status(200).send(pdf);
  } catch (err) {
    console.error("GET /api/negotiate/:token/contract error:", err);
    res.status(500).json({ error: "Gagal membuat dokumen kontrak PDF." });
  }
});

export default router;
