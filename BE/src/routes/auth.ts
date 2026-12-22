import bcrypt from "bcryptjs";
import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool } from "../config/db";

const router = Router();
const COOKIE_NAME = "limetra_token";

interface AuthTokenPayload {
  sub: number;
  email: string;
  role: string;
}

interface UserRow {
  id: number;
  full_name: string;
  brand_name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: Date;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured in BE/.env");
  }
  return secret;
}

function serializeUser(row: Omit<UserRow, "password_hash">) {
  return {
    id: row.id,
    fullName: row.full_name,
    brandName: row.brand_name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function parseCookieHeader(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  return parseCookieHeader(req.headers.cookie, COOKIE_NAME);
}

function setAuthCookie(res: Response, token: string, remember: boolean) {
  const maxAgeSeconds = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: maxAgeSeconds * 1000,
    path: "/",
  });
}

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(120),
  brandName: z.string().trim().min(2, "Nama brand/agensi minimal 2 karakter").max(160),
  email: z.string().trim().toLowerCase().email("Format email tidak valid").max(255),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  remember: z.boolean().optional().default(true),
});

router.post("/register", async (req: Request, res: Response) => {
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
      `INSERT INTO users (full_name, brand_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'brand')
       RETURNING id, full_name, brand_name, email, role, created_at`,
      [fullName, brandName, email, passwordHash]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role } satisfies AuthTokenPayload,
      getJwtSecret(),
      { expiresIn: "30d" }
    );

    setAuthCookie(res, token, true);
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Terjadi kesalahan saat mendaftarkan akun." });
  }
});

router.post("/login", async (req: Request, res: Response) => {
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
      `SELECT id, full_name, brand_name, email, password_hash, role, created_at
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
    res.status(200).json({ token, user: serializeUser(user) });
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
      `SELECT id, full_name, brand_name, email, role, created_at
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
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.status(200).json({ status: "ok" });
});

export default router;
