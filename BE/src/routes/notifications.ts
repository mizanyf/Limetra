import { Response, Router } from "express";
import { pool } from "../config/db";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { makeId } from "../utils/id";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT id, title, message, type, link, is_read, created_at
       FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user!.id]
    );
    const unread = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [req.user!.id]
    );
    res.status(200).json({
      notifications: result.rows.map((r) => ({
        id: r.id,
        title: r.title,
        message: r.message,
        type: r.type,
        link: r.link,
        isRead: r.is_read,
        createdAt: r.created_at,
      })),
      unreadCount: unread.rows[0]?.cnt ?? 0,
    });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    res.status(500).json({ error: "Gagal memuat notifikasi." });
  }
});

router.patch("/:id/read", async (req: AuthenticatedRequest, res: Response) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user!.id]
    );
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("PATCH /api/notifications/:id/read error:", err);
    res.status(500).json({ error: "Gagal menandai notifikasi." });
  }
});

router.post("/read-all", async (req: AuthenticatedRequest, res: Response) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1`,
      [req.user!.id]
    );
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("POST /api/notifications/read-all error:", err);
    res.status(500).json({ error: "Gagal menandai semua notifikasi." });
  }
});

export async function createNotification(input: {
  userId: number;
  title: string;
  message: string;
  type?: string;
  link?: string;
}): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO notifications (id, user_id, title, message, type, link) VALUES ($1, $2, $3, $4, $5, $6)`,
      [makeId("ntf"), input.userId, input.title, input.message, input.type || "INFO", input.link || null]
    );
  } catch (err) {
    console.error("createNotification error:", err);
  }
}

export default router;
