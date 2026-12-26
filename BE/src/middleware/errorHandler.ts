import { NextFunction, Request, Response } from "express";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Format JSON pada body request tidak valid." });
    return;
  }

  const errWithStatus = err as { status?: number; message?: string };
  if (errWithStatus?.status === 403) {
    res.status(403).json({ error: errWithStatus.message || "Akses ditolak." });
    return;
  }

  console.error("Unhandled API error:", err);
  res.status(500).json({ error: "Terjadi kesalahan internal pada server." });
}
