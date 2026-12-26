import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../config/db";

export const COOKIE_NAME = "limetra_token";

export interface AuthTokenPayload {
  sub: number;
  email: string;
  role: string;
}

export interface AuthUser {
  id: number;
  fullName: string;
  brandName: string;
  email: string;
  role: string;
  emailVerified: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured in BE/.env");
  }
  return secret;
}

function parseCookieHeader(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  return parseCookieHeader(req.headers.cookie, COOKIE_NAME);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Belum login." });
    return;
  }

  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as AuthTokenPayload;
    const result = await pool.query(
      "SELECT id, full_name, brand_name, email, role, email_verified FROM users WHERE id = $1",
      [payload.sub]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(401).json({ error: "Sesi tidak valid." });
      return;
    }

    req.user = {
      id: row.id,
      fullName: row.full_name,
      brandName: row.brand_name,
      email: row.email,
      role: row.role,
      emailVerified: Boolean(row.email_verified),
    };
    next();
  } catch {
    res.status(401).json({ error: "Sesi telah berakhir atau tidak valid." });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Belum login." });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Anda tidak memiliki izin untuk mengakses resource ini." });
      return;
    }
    next();
  };
}

export function requireVerifiedEmail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: "Belum login." });
    return;
  }
  if (!req.user.emailVerified) {
    res.status(403).json({
      error:
        "Verifikasi email Anda terlebih dahulu untuk melakukan tindakan ini. Cek kotak masuk atau kirim ulang tautan verifikasi di halaman akun.",
    });
    return;
  }
  next();
}
