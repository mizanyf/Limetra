import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { OAuth2Client } from "google-auth-library";
import { pool } from "../config/db";
import type { PoolClient } from "pg";
import { sendEmailViaResend, getPrimaryFrontendUrl } from "../services/email";
import { storage } from "../services/storage";
import {
  avatarImageUpload,
  detectImageBuffer,
  withSingleFileUpload,
} from "../middleware/upload";
import {
  COOKIE_NAME,
  extractToken,
  getJwtSecret,
  requireAuth,
  type AuthTokenPayload,
  type AuthenticatedRequest,
} from "../middleware/auth";

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." },
  standardHeaders: true,
  legacyHeaders: false,
});

const forgotPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    error: "Terlalu banyak permintaan reset kata sandi. Coba lagi dalam 15 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const resetPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    error: "Terlalu banyak percobaan reset kata sandi. Coba lagi dalam 15 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const registerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    error: "Terlalu banyak percobaan pendaftaran. Coba lagi dalam 15 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const verifyEmailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: {
    error: "Terlalu banyak percobaan verifikasi email. Coba lagi dalam 15 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

interface UserRow {
  id: number;
  full_name: string;
  brand_name: string;
  email: string;
  password_hash: string;
  auth_provider?: string;
  role: string;
  email_verified: boolean;
  has_password?: boolean;
  avatar_key?: string | null;
  avatar_updated_at?: Date | string | null;
  created_at: Date;
}

function buildAvatarUrl(row: { id: number; avatar_key?: string | null; avatar_updated_at?: Date | string | null }): string | null {
  if (!row.avatar_key) return null;
  const ts = row.avatar_updated_at ? new Date(row.avatar_updated_at).getTime() : 0;
  return `/api/auth/avatar/${row.id}${ts ? `?v=${ts}` : ""}`;
}

function serializeUser(
  row: Omit<UserRow, "password_hash"> & { email_verified?: boolean; has_password?: boolean }
) {
  return {
    id: row.id,
    fullName: row.full_name,
    brandName: row.brand_name,
    email: row.email,
    role: row.role,
    emailVerified: row.email_verified ?? false,
    avatarUrl: buildAvatarUrl(row),
    ...(typeof row.has_password === "boolean" ? { hasPassword: row.has_password } : {}),
    createdAt: row.created_at,
  };
}

function setAuthCookie(res: Response, token: string, remember: boolean) {
  const maxAgeSeconds = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: maxAgeSeconds * 1000,
    path: "/",
  });
}

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(120, "Nama lengkap maksimal 120 karakter"),
  brandName: z.string().trim().min(2, "Nama brand/agensi minimal 2 karakter").max(160, "Nama brand/agensi maksimal 160 karakter"),
  email: z.string().trim().toLowerCase().email("Format email tidak valid").max(255, "Email maksimal 255 karakter"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(128, "Kata sandi maksimal 128 karakter"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  remember: z.boolean().optional().default(true),
});

router.post("/register", registerRateLimiter, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Data pendaftaran tidak valid.",
    });
    return;
  }

  const { fullName, brandName, email, password } = parsed.data;

  try {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      res.status(409).json({ error: "Email sudah terdaftar. Silakan masuk." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query<Omit<UserRow, "password_hash">>(
      `INSERT INTO users (full_name, brand_name, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, 'brand', FALSE)
       RETURNING id, full_name, brand_name, email, role, created_at, email_verified`,
      [fullName, brandName, email, passwordHash]
    );

    const user = result.rows[0];

    // Insert verification token first so the emailed link is guaranteed valid
    const verifyToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO email_verification_tokens (user_id, email, token, expires_at) VALUES ($1, $2, $3, $4)`,
      [user.id, email, verifyToken, expiresAt]
    );
    const frontendUrl = getPrimaryFrontendUrl();
    void sendEmailViaResend({
      to: email,
      subject: "Verifikasi Email Akun Limetra",
      html: `<div style="font-family:Arial,sans-serif;color:#090514;max-width:480px;margin:0 auto;">
        <h2>Verifikasi Email Anda</h2>
        <p style="color:#475569;font-size:14px;">Klik tautan berikut untuk memverifikasi email Anda:</p>
        <p><a href="${frontendUrl}/verifikasi-email?token=${verifyToken}" style="color:#6D28D9;">Verifikasi Email</a></p>
        <p style="color:#64748B;font-size:12px;">Tautan berlaku 24 jam. Jika Anda tidak mendaftar, abaikan email ini.</p>
      </div>`,
    }).catch(() => {});

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role } satisfies AuthTokenPayload,
      getJwtSecret(),
      { expiresIn: "30d" }
    );

    setAuthCookie(res, token, true);
    res.status(201).json({ token, user: serializeUser({ ...user, has_password: true }) });
  } catch (err) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      res.status(409).json({ error: "Email sudah terdaftar. Silakan masuk." });
      return;
    }
    console.error("Register error:", err);
    res.status(500).json({ error: "Terjadi kesalahan saat mendaftarkan akun." });
  }
});

router.post("/login", authRateLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Data login tidak valid.",
    });
    return;
  }

  const { email, password, remember } = parsed.data;

  try {
    const result = await pool.query<UserRow>(
      `SELECT id, full_name, brand_name, email, password_hash, role, email_verified, avatar_key, avatar_updated_at, created_at
       FROM users WHERE email = $1`,
      [email]
    );

    const user = result.rows[0];
    if (!user) {
      res.status(401).json({ error: "Email atau kata sandi salah." });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: "Email atau kata sandi salah." });
      return;
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role } satisfies AuthTokenPayload,
      getJwtSecret(),
      { expiresIn: remember ? "30d" : "1d" }
    );

    setAuthCookie(res, token, remember);
    res.status(200).json({
      token,
      user: serializeUser({ ...user, has_password: user.password_hash !== "" }),
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Terjadi kesalahan saat memproses login." });
  }
});

router.get("/me", async (req: Request, res: Response) => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Belum login." });
    return;
  }

  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as AuthTokenPayload;
    const result = await pool.query<Omit<UserRow, "password_hash">>(
      `SELECT id, full_name, brand_name, email, role, email_verified, avatar_key, avatar_updated_at, (password_hash <> '') AS has_password, created_at
       FROM users WHERE id = $1`,
      [payload.sub]
    );

    const user = result.rows[0];
    if (!user) {
      res.status(401).json({ error: "Sesi tidak valid." });
      return;
    }

    res.status(200).json({ user: serializeUser(user) });
  } catch {
    res.status(401).json({ error: "Sesi telah berakhir atau tidak valid." });
  }
});

router.post("/logout", (_req: Request, res: Response) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
  });
  res.status(200).json({ status: "ok" });
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid."),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid."),
  code: z.string().trim().regex(/^\d{6}$/, "Kode verifikasi harus 6 digit angka."),
  newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter.").max(128),
});

async function sendResetEmailViaResend(to: string, code: string): Promise<boolean> {
  return sendEmailViaResend({
    to,
    subject: "Kode Verifikasi Reset Kata Sandi Limetra",
    html: `
      <div style="font-family: Arial, sans-serif; color: #090514; max-width: 480px; margin: 0 auto;">
        <h2 style="margin-bottom: 8px;">Reset Kata Sandi Limetra</h2>
        <p style="color: #475569; font-size: 14px;">Gunakan kode verifikasi 6 digit berikut untuk mengatur ulang kata sandi Anda. Kode berlaku selama 15 menit.</p>
        <div style="margin: 20px 0; padding: 14px 20px; border-radius: 12px; background: #F5F3FF; font-size: 28px; font-weight: 700; letter-spacing: 8px; text-align: center; color: #6D28D9;">
          ${code}
        </div>
        <p style="color: #64748B; font-size: 12px;">Jika Anda tidak meminta reset kata sandi, abaikan email ini.</p>
      </div>
    `,
  });
}

router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  async (req: Request, res: Response) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Email tidak valid." });
    return;
  }

  const { email } = parsed.data;
  const genericResponse = {
    message: "Jika email terdaftar, kode verifikasi 6 digit telah dikirim.",
  };

  try {
    const userRes = await pool.query("SELECT id, email FROM users WHERE email = $1", [email]);
    const user = userRes.rows[0];

    // Generic message so account existence isn't leaked
    if (!user) {
      res.status(200).json(genericResponse);
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Insert the new code first; old codes stay active until the new code is delivered.
    const inserted = await pool.query(
      `INSERT INTO password_reset_codes (user_id, email, code, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [user.id, email, code, expiresAt]
    );
    const newCodeId = inserted.rows[0]?.id as string | undefined;

    const emailSent = await sendResetEmailViaResend(email, code);
    if (!emailSent) {
      console.warn(
        `[Limetra] Email verifikasi reset kata sandi gagal dikirim untuk ${email}. Periksa konfigurasi RESEND_API_KEY.`
      );
      // New code was never delivered; discard it so old codes remain usable.
      if (newCodeId) {
        await pool.query("DELETE FROM password_reset_codes WHERE id = $1", [newCodeId]).catch(() => undefined);
      }
    } else {
      // Only deactivate older codes after the new code is successfully sent.
      await pool.query(
        "UPDATE password_reset_codes SET used = TRUE WHERE user_id = $1 AND used = FALSE AND id <> $2",
        [user.id, newCodeId]
      );
    }

    // Always return the same response regardless of account existence or delivery status.
    res.status(200).json(genericResponse);
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Gagal memproses permintaan reset kata sandi." });
  }
});

router.post("/reset-password", resetPasswordRateLimiter, async (req: Request, res: Response) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data reset tidak valid." });
    return;
  }

  const { email, code, newPassword } = parsed.data;
  try {
    const activeRes = await pool.query(
      `SELECT id, user_id, code, expires_at, used, failed_attempts
       FROM password_reset_codes
       WHERE email = $1 AND used = FALSE
       ORDER BY created_at DESC
       LIMIT 1`,
      [email]
    );

    const record = activeRes.rows[0];
    if (!record) {
      res.status(400).json({ error: "Kode verifikasi tidak valid atau sudah digunakan." });
      return;
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      await pool.query("UPDATE password_reset_codes SET used = TRUE WHERE id = $1", [record.id]);
      res.status(400).json({ error: "Kode verifikasi telah kedaluwarsa. Silakan minta kode baru." });
      return;
    }

    if (record.code !== code) {
      const nextAttempts = Number(record.failed_attempts ?? 0) + 1;
      const invalidate = nextAttempts >= 5;
      await pool.query(
        "UPDATE password_reset_codes SET failed_attempts = $1, used = $2 WHERE id = $3",
        [nextAttempts, invalidate, record.id]
      );
      res.status(400).json({
        error: invalidate
          ? "Terlalu banyak percobaan kode salah. Silakan minta kode baru."
          : "Kode verifikasi tidak valid atau sudah digunakan.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [passwordHash, record.user_id]);
    await pool.query("UPDATE password_reset_codes SET used = TRUE WHERE user_id = $1", [record.user_id]);

    res.status(200).json({
      status: "ok",
      message: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Gagal memperbarui kata sandi." });
  }
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120, "Nama maksimal 120 karakter.").optional(),
    brandName: z.string().trim().min(2, "Nama brand minimal 2 karakter.").max(160, "Nama brand maksimal 160 karakter.").optional(),
  })
  .refine((d) => Boolean(d.name || d.brandName), {
    message: "Nama atau nama brand wajib diisi.",
  });

router.patch("/profile", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Data profil tidak valid.",
    });
    return;
  }

  const { name, brandName } = parsed.data;
  const userId = req.user!.id;

  try {
    const result = await pool.query<Omit<UserRow, "password_hash">>(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           brand_name = COALESCE($2, brand_name),
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, full_name, brand_name, email, role, email_verified, avatar_key, avatar_updated_at, (password_hash <> '') AS has_password, created_at`,
      [name ?? null, brandName ?? null, userId]
    );
    const user = result.rows[0];
    if (!user) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }
    res.status(200).json({ status: "ok", user: serializeUser(user) });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Gagal memperbarui profil." });
  }
});

// --- Account Avatar ---
router.get("/avatar/:userId", async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: "ID pengguna tidak valid." });
    return;
  }

  try {
    const result = await pool.query<{ avatar_key: string | null }>(
      "SELECT avatar_key FROM users WHERE id = $1",
      [userId]
    );
    const key = result.rows[0]?.avatar_key;
    if (!key) {
      res.status(404).json({ error: "Foto profil tidak ditemukan." });
      return;
    }

    const buffer = await storage.read(key);
    if (!buffer) {
      res.status(404).json({ error: "Berkas foto profil tidak ditemukan." });
      return;
    }

    const detected = detectImageBuffer(buffer);
    if (!detected) {
      res.status(415).json({ error: "Format foto profil tidak didukung." });
      return;
    }

    res.setHeader("Content-Type", detected.mime);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.status(200).send(buffer);
  } catch (err) {
    console.error("GET /api/auth/avatar/:userId error:", err);
    res.status(500).json({ error: "Gagal memuat foto profil." });
  }
});

router.post(
  "/avatar",
  requireAuth,
  withSingleFileUpload(avatarImageUpload.single("avatar"), "2 MB"),
  async (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: "Pilih berkas foto (JPG, PNG, atau WebP) terlebih dahulu." });
      return;
    }

    const detected = detectImageBuffer(file.buffer);
    if (!detected) {
      res.status(400).json({
        error: "Format gambar tidak valid. Gunakan berkas JPG, PNG, atau WebP (SVG tidak diizinkan).",
      });
      return;
    }

    const userId = req.user!.id;
    const newKey = `avatars/usr_${userId}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}${detected.ext}`;

    try {
      const prevRes = await pool.query<{ avatar_key: string | null }>(
        "SELECT avatar_key FROM users WHERE id = $1",
        [userId]
      );
      const oldKey = prevRes.rows[0]?.avatar_key || null;

      await storage.save(newKey, file.buffer);

      const updated = await pool.query<Omit<UserRow, "password_hash">>(
        `UPDATE users
         SET avatar_key = $1, avatar_updated_at = NOW(), updated_at = NOW()
         WHERE id = $2
         RETURNING id, full_name, brand_name, email, role, email_verified, avatar_key, avatar_updated_at, (password_hash <> '') AS has_password, created_at`,
        [newKey, userId]
      );

      if (oldKey && oldKey !== newKey) {
        void storage.remove(oldKey);
      }

      const user = updated.rows[0];
      res.status(200).json({
        status: "ok",
        avatarUrl: buildAvatarUrl(user),
        user: serializeUser(user),
      });
    } catch (err) {
      void storage.remove(newKey);
      console.error("POST /api/auth/avatar error:", err);
      res.status(500).json({ error: "Gagal menyimpan foto profil." });
    }
  }
);

router.delete("/avatar", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  try {
    const prevRes = await pool.query<{ avatar_key: string | null }>(
      "SELECT avatar_key FROM users WHERE id = $1",
      [userId]
    );
    const oldKey = prevRes.rows[0]?.avatar_key || null;

    const updated = await pool.query<Omit<UserRow, "password_hash">>(
      `UPDATE users
       SET avatar_key = NULL, avatar_updated_at = NULL, updated_at = NOW()
       WHERE id = $1
       RETURNING id, full_name, brand_name, email, role, email_verified, avatar_key, avatar_updated_at, (password_hash <> '') AS has_password, created_at`,
      [userId]
    );

    if (oldKey) {
      void storage.remove(oldKey);
    }

    const user = updated.rows[0];
    res.status(200).json({
      status: "ok",
      avatarUrl: null,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("DELETE /api/auth/avatar error:", err);
    res.status(500).json({ error: "Gagal menghapus foto profil." });
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter.").max(128, "Kata sandi baru maksimal 128 karakter."),
});

router.post("/change-password", authRateLimiter, requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Data kata sandi tidak valid.",
    });
    return;
  }

  const { currentPassword, newPassword } = parsed.data;
  const userId = req.user!.id;

  try {
    const result = await pool.query<UserRow>(
      `SELECT id, password_hash FROM users WHERE id = $1`,
      [userId]
    );
    const user = result.rows[0];
    if (!user) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }

    if (user.password_hash !== "") {
      if (!currentPassword) {
        res.status(400).json({ error: "Kata sandi saat ini wajib diisi." });
        return;
      }
      const valid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!valid) {
        res.status(403).json({ error: "Kata sandi saat ini tidak sesuai." });
        return;
      }
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [newHash, userId]);

    res.status(200).json({
      status: "ok",
      message: "Kata sandi berhasil diperbarui.",
    });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ error: "Gagal memperbarui kata sandi." });
  }
});

let cachedGoogleClient: OAuth2Client | null = null;
function getGoogleClient(): OAuth2Client {
  if (!cachedGoogleClient) {
    cachedGoogleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }
  return cachedGoogleClient;
}

const googleAuthSchema = z.object({
  credential: z.string().trim().min(1, "Token Google tidak tersedia."),
});

router.post("/google", authRateLimiter, async (req: Request, res: Response) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    res.status(503).json({ error: "Login Google belum dikonfigurasi. Silakan gunakan email dan kata sandi." });
    return;
  }

  const parsed = googleAuthSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Token Google tidak tersedia." });
    return;
  }
  const { credential } = parsed.data;

  try {
    const ticket = await getGoogleClient().verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload) {
      res.status(401).json({ error: "Token Google tidak valid." });
      return;
    }

    if (payload.email_verified !== true) {
      res.status(401).json({ error: "Email Google Anda belum terverifikasi." });
      return;
    }

    const email = payload.email?.toLowerCase();
    const name = (payload.name || "").trim() || "Pengguna Google";
    if (!email) {
      res.status(400).json({ error: "Email tidak tersedia dari akun Google." });
      return;
    }

    const existing = await pool.query<UserRow>(
      `SELECT id, full_name, brand_name, email, password_hash, auth_provider, role, created_at, email_verified, avatar_key, avatar_updated_at
       FROM users WHERE email = $1`,
      [email]
    );

    let user: UserRow;
    if (existing.rows.length > 0) {
      const existingUser = existing.rows[0];
      if (existingUser.auth_provider !== "google" && existingUser.password_hash !== "") {
        res.status(409).json({ error: "Email ini sudah terdaftar dengan kata sandi. Silakan masuk menggunakan kata sandi Anda." });
        return;
      }
      user = existingUser;
    } else {
      const brandName = name.length > 0 ? name : email.split("@")[0];
      const insertResult = await pool.query<Omit<UserRow, "password_hash">>(
        `INSERT INTO users (full_name, brand_name, email, password_hash, auth_provider, role, email_verified)
         VALUES ($1, $2, $3, $4, 'google', 'brand', TRUE)
         RETURNING id, full_name, brand_name, email, auth_provider, role, created_at, email_verified`,
        [name, brandName, email, ""]
      );
      user = { ...(insertResult.rows[0] as unknown as UserRow), password_hash: "" };
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role } satisfies AuthTokenPayload,
      getJwtSecret(),
      { expiresIn: "30d" }
    );

    setAuthCookie(res, token, true);
    res.status(200).json({
      token,
      user: serializeUser({ ...user, has_password: user.password_hash !== "" }),
    });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(401).json({ error: "Gagal memverifikasi akun Google." });
  }
});

// --- Email verification ---
const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, "Token verifikasi wajib diisi."),
});

router.post("/verify-email", verifyEmailRateLimiter, async (req: Request, res: Response) => {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Token tidak valid." });
    return;
  }

  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const consumed = await client.query(
      `UPDATE email_verification_tokens
       SET used = TRUE
       WHERE token = $1 AND used = FALSE AND expires_at > NOW()
       RETURNING user_id`,
      [parsed.data.token]
    );
    const row = consumed.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "Token verifikasi tidak valid, sudah terpakai, atau kedaluwarsa." });
      return;
    }

    await client.query("UPDATE users SET email_verified = TRUE, updated_at = NOW() WHERE id = $1", [row.user_id]);
    await client.query("COMMIT");

    res.status(200).json({ status: "ok", message: "Email berhasil diverifikasi." });
  } catch (err) {
    await client?.query("ROLLBACK").catch(() => {});
    console.error("Verify email error:", err);
    res.status(500).json({ error: "Gagal memverifikasi email." });
  } finally {
    client?.release();
  }
});

const resendVerificationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: { error: "Terlalu banyak permintaan verifikasi. Coba lagi dalam 15 menit." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/resend-verification", resendVerificationRateLimiter, requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  try {
    const userRes = await pool.query<UserRow>(
      `SELECT id, full_name, email, email_verified FROM users WHERE id = $1`,
      [userId]
    );
    const user = userRes.rows[0];
    if (!user) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }
    if (user.email_verified) {
      res.status(200).json({ status: "ok", message: "Email sudah terverifikasi." });
      return;
    }

    const verifyToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO email_verification_tokens (user_id, email, token, expires_at) VALUES ($1, $2, $3, $4)`,
      [userId, user.email, verifyToken, expiresAt]
    );

    const frontendUrl = getPrimaryFrontendUrl();
    void sendEmailViaResend({
      to: user.email,
      subject: "Verifikasi Email Akun Limetra",
      html: `<div style="font-family:Arial,sans-serif;color:#090514;max-width:480px;margin:0 auto;">
        <h2>Verifikasi Email Anda</h2>
        <p style="color:#475569;font-size:14px;">Klik tautan berikut untuk memverifikasi email Anda:</p>
        <p><a href="${frontendUrl}/verifikasi-email?token=${verifyToken}" style="color:#6D28D9;">Verifikasi Email</a></p>
        <p style="color:#64748B;font-size:12px;">Tautan berlaku 24 jam.</p>
      </div>`,
    }).catch(() => {});

    res.status(200).json({ status: "ok", message: "Email verifikasi telah dikirim." });
  } catch (err) {
    console.error("Resend verification error:", err);
    res.status(500).json({ error: "Gagal mengirim ulang verifikasi email." });
  }
});

export default router;
