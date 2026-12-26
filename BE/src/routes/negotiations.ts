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
import {
  contractPdfUpload,
  isPdfBuffer,
  sanitizeDownloadFilename,
  withSingleFileUpload,
} from "../middleware/upload";
import { storage } from "../services/storage";
import {
  buildStructuredContractPdfBuffer,
  formatIdr,
} from "../guardrails/engine";
import { makeId } from "../utils/id";
import { escapeHtml, sendEmailViaResend } from "../services/email";
import { createNotification } from "./notifications";

const router = Router();
router.use(requireAuth, requireRole("brand"));

async function getOwnedNegotiation(negId: string, userId: number) {
  const res = await pool.query(
    `SELECT n.*, c.user_id, c.title AS campaign_title,
            CASE WHEN n.deliverables IS NOT NULL AND jsonb_typeof(n.deliverables) = 'array' AND jsonb_array_length(n.deliverables) > 0 THEN n.deliverables ELSE c.deliverables END AS deliverables,
            c.usage_rights_days, c.platform_scope, c.publish_window, u.brand_name
     FROM negotiations n
     JOIN campaigns c ON c.id = n.campaign_id
     JOIN users u ON u.id = c.user_id
     WHERE n.id = $1`,
    [negId]
  );
  const row = res.rows[0];
  if (!row) return { status: 404 as const, row: null };
  if (Number(row.user_id) !== userId) return { status: 403 as const, row: null };
  return { status: 200 as const, row };
}

async function getOwnedNegotiationForUpdate(
  client: PoolClient,
  negId: string,
  userId: number
) {
  const res = await client.query(
    `SELECT n.*, c.user_id, c.title AS campaign_title,
            CASE WHEN n.deliverables IS NOT NULL AND jsonb_typeof(n.deliverables) = 'array' AND jsonb_array_length(n.deliverables) > 0 THEN n.deliverables ELSE c.deliverables END AS deliverables,
            c.usage_rights_days, c.notify_hitl, u.brand_name
     FROM negotiations n
     JOIN campaigns c ON c.id = n.campaign_id
     JOIN users u ON u.id = c.user_id
     WHERE n.id = $1
     FOR UPDATE OF n`,
    [negId]
  );
  const row = res.rows[0];
  if (!row) return { status: 404 as const, row: null };
  if (Number(row.user_id) !== userId) return { status: 403 as const, row: null };
  return { status: 200 as const, row };
}

const approveSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

const rejectSchema = z.object({
  reason: z.string().trim().min(1, "Alasan penolakan wajib diisi.").max(500),
  reopen: z.boolean().optional().default(false),
});

const brandMessageSchema = z.object({
  body: z.string().trim().min(1, "Pesan wajib diisi.").max(1000, "Pesan maksimal 1000 karakter."),
});

function serializeMessage(m: Record<string, unknown>) {
  return {
    id: m.id,
    sender: m.sender,
    body: m.body,
    askedAmount: m.asked_amount !== null && m.asked_amount !== undefined ? Number(m.asked_amount) : null,
    offerAmount: m.offer_amount !== null && m.offer_amount !== undefined ? Number(m.offer_amount) : null,
    blocked: Boolean(m.blocked),
    createdAt: m.created_at,
  };
}

router.get("/:negId/messages", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedNegotiation(String(req.params.negId), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    const result = await pool.query(
      `SELECT id, sender, body, asked_amount, offer_amount, blocked, created_at
       FROM negotiation_messages
       WHERE negotiation_id = $1
       ORDER BY created_at ASC`,
      [check.row.id]
    );

    res.status(200).json({
      negotiationId: check.row.id,
      status: check.row.status,
      messages: result.rows.map(serializeMessage),
    });
  } catch (err) {
    console.error("GET /api/negotiations/:negId/messages error:", err);
    res.status(500).json({ error: "Gagal memuat pesan negosiasi." });
  }
});

router.post("/:negId/messages", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = brandMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Pesan tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const check = await getOwnedNegotiationForUpdate(client, String(req.params.negId), req.user!.id);
    if (!check.row) {
      await client.query("ROLLBACK");
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (check.row.status !== "ESCALATED") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: "Pesan manual hanya dapat dikirim pada sesi yang telah diambil alih (ESCALATED).",
      });
      return;
    }

    const inserted = await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body)
       VALUES ($1, $2, 'brand', $3)
       RETURNING id, sender, body, asked_amount, offer_amount, blocked, created_at`,
      [makeId("msg"), check.row.id, parsed.data.body]
    );

    await client.query("UPDATE negotiations SET updated_at = NOW() WHERE id = $1", [check.row.id]);
    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'MANUAL_MESSAGE', 'INFO', $4, 'BRAND_REPLY_SENT', $5)`,
      [
        makeId("log"),
        check.row.campaign_id,
        check.row.id,
        check.row.creator_handle,
        `Brand Manager mengirim balasan manual: ${parsed.data.body.slice(0, 180)}`,
      ]
    );

    await client.query("COMMIT");
    res.status(201).json({ message: serializeMessage(inserted.rows[0]) });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiations/:negId/messages error:", err);
    res.status(500).json({ error: "Gagal mengirim pesan." });
  } finally {
    client?.release();
  }
});

router.post("/:negId/approve", requireVerifiedEmail, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = approveSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Catatan persetujuan tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const check = await getOwnedNegotiationForUpdate(client, String(req.params.negId), req.user!.id);
    if (!check.row) {
      await client.query("ROLLBACK");
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (!["PENDING_APPROVAL", "ESCALATED"].includes(check.row.status)) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Hanya negosiasi berstatus PENDING_APPROVAL atau ESCALATED yang dapat disetujui (status saat ini: ${check.row.status}).`,
      });
      return;
    }

    const campRes = await client.query(
      `SELECT total_budget FROM campaigns WHERE id = $1 FOR UPDATE`,
      [check.row.campaign_id]
    );
    const totalBudget = Number(campRes.rows[0]?.total_budget || 0);
    const committedRes = await client.query(
      `SELECT COALESCE(SUM(current_offer_amount), 0) AS committed
       FROM negotiations
       WHERE campaign_id = $1 AND status = 'AGREED' AND id <> $2`,
      [check.row.campaign_id, check.row.id]
    );
    const committed = Number(committedRes.rows[0]?.committed || 0);
    const offerAmount = Number(check.row.current_offer_amount || 0);
    if (totalBudget > 0 && committed + offerAmount > totalBudget) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Total dana disetujui (${formatIdr(committed + offerAmount)}) melebihi total anggaran kampanye (${formatIdr(totalBudget)}).`,
      });
      return;
    }

    const updated = await client.query(
      `UPDATE negotiations
       SET status = 'AGREED',
           approval_note = $1,
           approved_at = NOW(),
           updated_at = NOW()
       WHERE id = $2 AND status = $3
       RETURNING id, status, approved_at`,
      [parsed.data.note || null, check.row.id, check.row.status]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status negosiasi sudah berubah. Muat ulang halaman." });
      return;
    }

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'HITL_APPROVED', 'INFO', $4, 'TRANSITION_TO_AGREED', $5)`,
      [
        makeId("log"),
        check.row.campaign_id,
        check.row.id,
        check.row.creator_handle,
        `Disetujui manual oleh ${req.user!.fullName} pada nilai ${formatIdr(Number(check.row.current_offer_amount))}.`,
      ]
    );

    await client.query("COMMIT");

    // Notifikasi email ke brand tentang persetujuan (fire-and-forget, non-blocking)
    void (async () => {
      try {
        const brandRes = await pool.query(
          `SELECT u.id, u.email FROM users u JOIN campaigns c ON c.user_id = u.id WHERE c.id = $1`,
          [check.row.campaign_id]
        );
        const brandUser = brandRes.rows[0];
        if (brandUser) {
          if (check.row.notify_hitl !== false) {
            const safeTitle = escapeHtml(String(check.row.campaign_title));
            const safeHandle = escapeHtml(String(check.row.creator_handle));
            await sendEmailViaResend({
              to: brandUser.email,
              subject: `Kesepakatan Negosiasi Disetujui - ${check.row.campaign_title}`,
              html: `
                <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
                  <h2 style="margin-bottom: 8px;">Kesepakatan Negosiasi Disetujui</h2>
                  <p style="color: #475569; font-size: 14px;">Kesepakatan negosiasi untuk kampanye <strong>${safeTitle}</strong> dengan kreator <strong>${safeHandle}</strong> telah disetujui.</p>
                  <p style="color: #475569; font-size: 14px;">Nilai akhir: <strong>${formatIdr(Number(check.row.current_offer_amount))}</strong></p>
                  <p style="color: #64748B; font-size: 12px;">Unduh dokumen kontrak PDF dari dashboard Limetra.</p>
                </div>
              `,
            }).catch(() => {});
          }

          await createNotification({
            userId: brandUser.id,
            title: "Negosiasi Disetujui",
            message: `Kesepakatan dengan ${check.row.creator_handle} untuk ${check.row.campaign_title} telah disetujui.`,
            type: "SUCCESS",
            link: `/dashboard/campaigns/${check.row.campaign_id}/contracts`,
          });
        }
      } catch {}
    })();

    const row = updated.rows[0];
    res.status(200).json({
      negotiationId: row.id,
      status: row.status,
      approvedAt: row.approved_at,
      contractPdfUrl: `/api/negotiations/${row.id}/contract/pdf`,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiations/:negId/approve error:", err);
    res.status(500).json({ error: "Gagal menyetujui kesepakatan." });
  } finally {
    client?.release();
  }
});

router.post("/:negId/reject", requireVerifiedEmail, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = rejectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Alasan penolakan tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const check = await getOwnedNegotiationForUpdate(client, String(req.params.negId), req.user!.id);
    if (!check.row) {
      await client.query("ROLLBACK");
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (!["PENDING_APPROVAL", "ESCALATED"].includes(check.row.status)) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Hanya negosiasi berstatus PENDING_APPROVAL atau ESCALATED yang dapat direvisi atau ditolak (status saat ini: ${check.row.status}).`,
      });
      return;
    }

    const nextStatus = parsed.data.reopen ? "NEGOTIATING" : "REJECTED";
    const updated = await client.query(
      `UPDATE negotiations
       SET status = $1,
           reject_reason = $2,
           updated_at = NOW()
       WHERE id = $3 AND status = $4
       RETURNING id, status`,
      [nextStatus, parsed.data.reason, check.row.id, check.row.status]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status negosiasi sudah berubah. Muat ulang halaman." });
      return;
    }

    const reasonPrefix = parsed.data.reopen ? "[Permintaan Revisi]" : "[Penawaran Ditolak]";
    await client.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body)
       VALUES ($1, $2, 'brand', $3)`,
      [makeId("msg"), check.row.id, `${reasonPrefix} ${parsed.data.reason}`]
    );

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'HITL_REJECTED', 'INFO', $4, $5, $6)`,
      [
        makeId("log"),
        check.row.campaign_id,
        check.row.id,
        check.row.creator_handle,
        `TRANSITION_TO_${nextStatus}`,
        parsed.data.reason,
      ]
    );

    await client.query("COMMIT");

    // Notifikasi email ke brand tentang penolakan (fire-and-forget, non-blocking)
    void (async () => {
      try {
        const brandRes = await pool.query(
          `SELECT u.id, u.email FROM users u JOIN campaigns c ON c.user_id = u.id WHERE c.id = $1`,
          [check.row.campaign_id]
        );
        const brandUser = brandRes.rows[0];
        if (brandUser) {
          if (check.row.notify_hitl !== false) {
            const safeTitle = escapeHtml(String(check.row.campaign_title));
            const safeHandle = escapeHtml(String(check.row.creator_handle));
            const safeReason = parsed.data.reason ? escapeHtml(parsed.data.reason) : "";
            await sendEmailViaResend({
              to: brandUser.email,
              subject: `Penawaran Negosiasi Ditolak - ${check.row.campaign_title}`,
              html: `
                <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
                  <h2 style="margin-bottom: 8px;">Penawaran Negosiasi Ditolak</h2>
                  <p style="color: #475569; font-size: 14px;">Penawaran negosiasi untuk kampanye <strong>${safeTitle}</strong> dengan kreator <strong>${safeHandle}</strong> telah ditolak.</p>
                  ${safeReason ? `<p style="color: #475569; font-size: 14px;">Alasan: ${safeReason}</p>` : ""}
                  <p style="color: #64748B; font-size: 12px;">Masuk ke dashboard Limetra untuk meninjau detail penolakan.</p>
                </div>
              `,
            }).catch(() => {});
          }

          await createNotification({
            userId: brandUser.id,
            title: "Negosiasi Ditolak",
            message: `Penawaran ${check.row.creator_handle} untuk ${check.row.campaign_title} telah ditolak.`,
            type: "WARNING",
            link: `/dashboard/campaigns/${check.row.campaign_id}/hitl`,
          });
        }
      } catch {}
    })();

    res.status(200).json({
      negotiationId: check.row.id,
      status: nextStatus,
      reason: parsed.data.reason,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiations/:negId/reject error:", err);
    res.status(500).json({ error: "Gagal menolak kesepakatan." });
  } finally {
    client?.release();
  }
});

router.post("/:negId/escalate", async (req: AuthenticatedRequest, res: Response) => {
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const check = await getOwnedNegotiationForUpdate(client, String(req.params.negId), req.user!.id);
    if (!check.row) {
      await client.query("ROLLBACK");
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (!["NEGOTIATING", "PENDING_APPROVAL"].includes(check.row.status)) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Sesi berstatus ${check.row.status} tidak dapat diambil alih manual.`,
      });
      return;
    }

    const updated = await client.query(
      `UPDATE negotiations
       SET status = 'ESCALATED', updated_at = NOW()
       WHERE id = $1 AND status = $2
       RETURNING id, status`,
      [check.row.id, check.row.status]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status negosiasi sudah berubah. Muat ulang halaman." });
      return;
    }

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'MANUAL_ESCALATION', 'MEDIUM', $4, 'TRANSITION_TO_ESCALATED', $5)`,
      [
        makeId("log"),
        check.row.campaign_id,
        check.row.id,
        check.row.creator_handle,
        `Negosiasi diambil alih manual oleh ${req.user!.fullName}.`,
      ]
    );

    await client.query("COMMIT");
    res.status(200).json({
      negotiationId: updated.rows[0].id,
      status: updated.rows[0].status,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiations/:negId/escalate error:", err);
    res.status(500).json({ error: "Gagal mengeskalasi negosiasi." });
  } finally {
    client?.release();
  }
});

router.post("/:negId/resume-ai", async (req: AuthenticatedRequest, res: Response) => {
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const check = await getOwnedNegotiationForUpdate(client, String(req.params.negId), req.user!.id);
    if (!check.row) {
      await client.query("ROLLBACK");
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (check.row.status !== "ESCALATED") {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: `Hanya negosiasi berstatus ESCALATED yang dapat dikembalikan ke AI (status saat ini: ${check.row.status}).`,
      });
      return;
    }

    const updated = await client.query(
      `UPDATE negotiations
       SET status = 'NEGOTIATING',
           updated_at = NOW()
       WHERE id = $1 AND status = 'ESCALATED'
       RETURNING id, status`,
      [check.row.id]
    );
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "Status negosiasi sudah berubah. Muat ulang halaman." });
      return;
    }

    await client.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES ($1, $2, $3, 'MANUAL_RESUME_AI', 'INFO', $4, 'TRANSITION_TO_NEGOTIATING', $5)`,
      [
        makeId("log"),
        check.row.campaign_id,
        check.row.id,
        check.row.creator_handle,
        `Negosiasi dikembalikan ke AI oleh ${req.user!.fullName}.`,
      ]
    );

    await client.query("COMMIT");
    res.status(200).json({
      negotiationId: updated.rows[0].id,
      status: updated.rows[0].status,
    });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("POST /api/negotiations/:negId/resume-ai error:", err);
    res.status(500).json({ error: "Gagal mengembalikan negosiasi ke AI." });
  } finally {
    client?.release();
  }
});

router.get("/:negId/contract/pdf", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedNegotiation(String(req.params.negId), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (check.row.status !== "AGREED") {
      res.status(409).json({ error: "Kontrak PDF hanya tersedia untuk negosiasi berstatus AGREED." });
      return;
    }

    const row = check.row;
    if (row.contract_source === "UPLOADED" && row.custom_contract_key) {
      const customPdf = await storage.read(String(row.custom_contract_key));
      if (!customPdf) {
        res.status(404).json({ error: "Berkas kontrak kustom tidak ditemukan di penyimpanan." });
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
    console.error("GET /api/negotiations/:negId/contract/pdf error:", err);
    res.status(500).json({ error: "Gagal mengunduh kontrak PDF." });
  }
});

router.post(
  "/:negId/contract/upload",
  requireVerifiedEmail,
  withSingleFileUpload(contractPdfUpload.single("file"), "5 MB"),
  async (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: "Pilih berkas kontrak PDF terlebih dahulu." });
      return;
    }
    if (!isPdfBuffer(file.buffer)) {
      res.status(400).json({ error: "Berkas tidak valid. Pastikan file adalah PDF asli (%PDF-)." });
      return;
    }

    const check = await getOwnedNegotiation(String(req.params.negId), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    if (check.row.status === "REJECTED" || check.row.status === "INVITED") {
      res.status(409).json({
        error: "Kontrak kustom tidak dapat diunggah untuk sesi yang belum dimulai atau sudah ditolak.",
      });
      return;
    }

    const newKey = `contracts/${check.row.id}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.pdf`;
    const safeName = sanitizeDownloadFilename(file.originalname || "", `kontrak-${check.row.id}.pdf`);
    const oldKey = check.row.custom_contract_key ? String(check.row.custom_contract_key) : null;

    try {
      await storage.save(newKey, file.buffer);
      const updated = await pool.query(
        `UPDATE negotiations
         SET contract_source = 'UPLOADED',
             custom_contract_key = $1,
             custom_contract_filename = $2,
             custom_contract_uploaded_at = NOW(),
             updated_at = NOW()
         WHERE id = $3
         RETURNING contract_source, custom_contract_filename, custom_contract_uploaded_at`,
        [newKey, safeName, check.row.id]
      );

      await pool.query(
        `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
         VALUES ($1, $2, $3, 'CUSTOM_CONTRACT_UPLOADED', 'INFO', $4, 'CONTRACT_SOURCE_UPLOADED', $5)`,
        [
          makeId("log"),
          check.row.campaign_id,
          check.row.id,
          check.row.creator_handle,
          `Brand mengunggah kontrak PDF kustom: ${safeName}`,
        ]
      );

      if (oldKey && oldKey !== newKey) {
        void storage.remove(oldKey);
      }

      const row = updated.rows[0];
      res.status(200).json({
        contractSource: row.contract_source,
        customContractFilename: row.custom_contract_filename,
        customContractUploadedAt: row.custom_contract_uploaded_at,
      });
    } catch (err) {
      void storage.remove(newKey);
      console.error("POST /api/negotiations/:negId/contract/upload error:", err);
      res.status(500).json({ error: "Gagal mengunggah kontrak PDF kustom." });
    }
  }
);

router.delete("/:negId/contract/upload", requireVerifiedEmail, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const check = await getOwnedNegotiation(String(req.params.negId), req.user!.id);
    if (!check.row) {
      res.status(check.status).json({ error: check.status === 404 ? "Negosiasi tidak ditemukan." : "Akses ditolak." });
      return;
    }

    const oldKey = check.row.custom_contract_key ? String(check.row.custom_contract_key) : null;
    await pool.query(
      `UPDATE negotiations
       SET contract_source = 'AUTO',
           custom_contract_key = NULL,
           custom_contract_filename = NULL,
           custom_contract_uploaded_at = NULL,
           updated_at = NOW()
       WHERE id = $1`,
      [check.row.id]
    );

    if (oldKey) {
      void storage.remove(oldKey);
      await pool.query(
        `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
         VALUES ($1, $2, $3, 'CUSTOM_CONTRACT_REMOVED', 'INFO', $4, 'CONTRACT_SOURCE_AUTO', $5)`,
        [
          makeId("log"),
          check.row.campaign_id,
          check.row.id,
          check.row.creator_handle,
          "Brand mengembalikan kontrak ke template otomatis Limetra.",
        ]
      );
    }

    res.status(200).json({
      contractSource: "AUTO",
      customContractFilename: null,
      customContractUploadedAt: null,
    });
  } catch (err) {
    console.error("DELETE /api/negotiations/:negId/contract/upload error:", err);
    res.status(500).json({ error: "Gagal mengembalikan kontrak ke otomatis." });
  }
});

export default router;
