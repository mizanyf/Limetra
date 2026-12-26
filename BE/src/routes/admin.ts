import { Response, Router } from "express";
import { z } from "zod";
import { AUDIT_LOG_TYPES, AUDIT_SEVERITIES } from "../config/auditTypes";
import { pool } from "../config/db";
import { AuthenticatedRequest, requireAuth, requireRole } from "../middleware/auth";
import { getActiveModelLabel } from "../services/gemini";
import { makeId } from "../utils/id";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const killSwitchSchema = z.object({
  enabled: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

const kolSchema = z.object({
  handle: z.string().trim().min(2).max(120),
  niche: z.string().trim().min(2).max(80),
  publicAvgEngagement: z.number().int().nonnegative(),
  referenceRate: z.number().positive(),
  maxLimit: z.number().positive(),
});

const kolPatchSchema = kolSchema.partial().extend({
  calibrationStatus: z.enum(["TERKALIBRASI", "ANOMALI ER"]).optional(),
});

router.get("/ops/status", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [settings, activeNeg, blocked24h] = await Promise.all([
      pool.query("SELECT kill_switch_enabled, kill_switch_reason, updated_at FROM system_settings WHERE id = 1"),
      pool.query("SELECT COUNT(*)::int AS cnt FROM negotiations WHERE status IN ('INVITED', 'NEGOTIATING', 'PENDING_APPROVAL')"),
      pool.query("SELECT COUNT(*)::int AS cnt FROM audit_logs WHERE type = 'PROMPT_INJECTION' AND created_at >= NOW() - INTERVAL '24 hours'"),
    ]);

    const killSwitchEnabled = Boolean(settings.rows[0]?.kill_switch_enabled);
    res.status(200).json({
      engineStatus: killSwitchEnabled ? "PAUSED" : "ACTIVE",
      killSwitchEnabled,
      killSwitchReason: settings.rows[0]?.kill_switch_reason || null,
      model: getActiveModelLabel(),
      avgLatencyMs: 0,
      activeNegotiations: activeNeg.rows[0]?.cnt ?? 0,
      blockedAttempts24h: blocked24h.rows[0]?.cnt ?? 0,
      updatedAt: settings.rows[0]?.updated_at,
    });
  } catch (err) {
    console.error("GET /api/admin/ops/status error:", err);
    res.status(500).json({ error: "Gagal memuat status AI Ops." });
  }
});

router.post("/kill-switch", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = killSwitchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Payload kill-switch tidak valid." });
    return;
  }

  try {
    const updated = await pool.query(
      `UPDATE system_settings
       SET kill_switch_enabled = $1,
           kill_switch_reason = $2,
           updated_at = NOW()
       WHERE id = 1
       RETURNING kill_switch_enabled, kill_switch_reason, updated_at`,
      [parsed.data.enabled, parsed.data.reason || null]
    );

    await pool.query(
      `INSERT INTO audit_logs (id, type, severity, action_taken, detail)
       VALUES ($1, 'KILL_SWITCH', $2, $3, $4)`,
      [
        makeId("log"),
        parsed.data.enabled ? "HIGH" : "INFO",
        parsed.data.enabled ? "ENABLED" : "DISABLED",
        parsed.data.reason || `Kill-switch diubah oleh ${req.user!.email}.`,
      ]
    );

    const row = updated.rows[0];
    res.status(200).json({
      killSwitchEnabled: Boolean(row.kill_switch_enabled),
      reason: row.kill_switch_reason,
      updatedAt: row.updated_at,
    });
  } catch (err) {
    console.error("POST /api/admin/kill-switch error:", err);
    res.status(500).json({ error: "Gagal memperbarui Kill-Switch." });
  }
});

router.get("/audit-logs", async (req: AuthenticatedRequest, res: Response) => {
  const rawSeverity = typeof req.query.severity === "string" ? req.query.severity.trim() : "";
  const severity = rawSeverity ? rawSeverity.toUpperCase() : null;
  const type = typeof req.query.type === "string" ? req.query.type.toUpperCase() : null;
  const limitRaw = Number(req.query.limit || 50);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.round(limitRaw), 1), 200) : 50;

  if (severity && !(AUDIT_SEVERITIES as readonly string[]).includes(severity)) {
    res.status(400).json({
      error: "Severity audit tidak dikenal.",
      allowedSeverities: AUDIT_SEVERITIES,
    });
    return;
  }

  if (type && !(AUDIT_LOG_TYPES as readonly string[]).includes(type)) {
    res.status(400).json({
      error: "Kategori audit tidak dikenal.",
      allowedTypes: AUDIT_LOG_TYPES,
    });
    return;
  }

  try {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (severity) {
      params.push(severity);
      conditions.push(`severity = $${params.length}`);
    }
    if (type) {
      params.push(type);
      conditions.push(`type = $${params.length}`);
    }
    params.push(limit);

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await pool.query(
      `SELECT id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail, created_at
       FROM audit_logs
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length}`,
      params
    );

    res.status(200).json({
      logs: result.rows.map((l) => ({
        id: l.id,
        campaignId: l.campaign_id,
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
    console.error("GET /api/admin/audit-logs error:", err);
    res.status(500).json({ error: "Gagal memuat audit logs." });
  }
});

router.get("/kols", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM master_kols ORDER BY created_at DESC");
    res.status(200).json({
      kols: result.rows.map((k) => ({
        id: k.id,
        handle: k.handle,
        niche: k.niche,
        publicAvgEngagement: Number(k.public_avg_engagement),
        referenceRate: Number(k.reference_rate),
        maxLimit: Number(k.max_limit),
        calibrationStatus:
          k.calibration_status === "ANOMALI ER" ? "ANOMALI ER" : "TERKALIBRASI",
        createdAt: k.created_at,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/kols error:", err);
    res.status(500).json({ error: "Gagal memuat Master KOL." });
  }
});

router.post("/kols", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = kolSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data KOL tidak valid." });
    return;
  }

  const handle = parsed.data.handle.startsWith("@") ? parsed.data.handle : `@${parsed.data.handle}`;
  try {
    const id = makeId("kol");
    const result = await pool.query(
      `INSERT INTO master_kols (id, handle, niche, public_avg_engagement, reference_rate, max_limit)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [id, handle, parsed.data.niche, parsed.data.publicAvgEngagement, Math.round(parsed.data.referenceRate), Math.round(parsed.data.maxLimit)]
    );
    const k = result.rows[0];
    res.status(201).json({
      kol: {
        id: k.id,
        handle: k.handle,
        niche: k.niche,
        publicAvgEngagement: Number(k.public_avg_engagement),
        referenceRate: Number(k.reference_rate),
        maxLimit: Number(k.max_limit),
      },
    });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      res.status(409).json({ error: "Handle KOL sudah terdaftar." });
      return;
    }
    console.error("POST /api/admin/kols error:", err);
    res.status(500).json({ error: "Gagal menambahkan KOL." });
  }
});

router.patch("/kols/:id", async (req: AuthenticatedRequest, res: Response) => {
  const parsed = kolPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data update KOL tidak valid." });
    return;
  }

  try {
    const d = parsed.data;
    const handle = d.handle ? (d.handle.startsWith("@") ? d.handle : `@${d.handle}`) : null;
    const result = await pool.query(
      `UPDATE master_kols
       SET handle = COALESCE($1, handle),
           niche = COALESCE($2, niche),
           public_avg_engagement = COALESCE($3, public_avg_engagement),
           reference_rate = COALESCE($4, reference_rate),
           max_limit = COALESCE($5, max_limit),
           calibration_status = COALESCE($6, calibration_status),
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        handle,
        d.niche ?? null,
        d.publicAvgEngagement ?? null,
        d.referenceRate !== undefined ? Math.round(d.referenceRate) : null,
        d.maxLimit !== undefined ? Math.round(d.maxLimit) : null,
        d.calibrationStatus ?? null,
        String(req.params.id),
      ]
    );
    const k = result.rows[0];
    if (!k) {
      res.status(404).json({ error: "KOL tidak ditemukan." });
      return;
    }
    res.status(200).json({
      kol: {
        id: k.id,
        handle: k.handle,
        niche: k.niche,
        publicAvgEngagement: Number(k.public_avg_engagement),
        referenceRate: Number(k.reference_rate),
        maxLimit: Number(k.max_limit),
        calibrationStatus:
          k.calibration_status === "ANOMALI ER" ? "ANOMALI ER" : "TERKALIBRASI",
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/kols/:id error:", err);
    res.status(500).json({ error: "Gagal memperbarui KOL." });
  }
});

router.post("/sandbox/reset", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    await pool.query("UPDATE system_settings SET kill_switch_enabled = FALSE, kill_switch_reason = NULL, updated_at = NOW() WHERE id = 1");
    await pool.query(
      `INSERT INTO audit_logs (id, type, severity, action_taken, detail)
       VALUES ($1, 'SANDBOX_RESET', 'INFO', 'RESET_COMPLETED', 'Pengaturan sandbox dikembalikan ke kondisi awal.')`,
      [makeId("log")]
    );
    res.status(200).json({
      status: "ok",
      message: "Data sandbox berhasil direset ke kondisi awal.",
      resetAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("POST /api/admin/sandbox/reset error:", err);
    res.status(500).json({ error: "Gagal mereset sandbox." });
  }
});

export default router;
