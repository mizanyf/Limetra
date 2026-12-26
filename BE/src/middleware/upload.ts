import type { NextFunction, Request, Response } from "express";
import multer from "multer";

export const MAX_CONTRACT_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export type DetectedImageType = {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: ".jpg" | ".png" | ".webp";
};

export function isPdfBuffer(buffer: Buffer): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

export function detectImageBuffer(buffer: Buffer): DetectedImageType | null {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }

  // Explicitly reject SVG or any other format
  return null;
}

export function sanitizeDownloadFilename(name: string, fallback = "kontrak.pdf"): string {
  const base = name.replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, " ").trim();
  if (!base) return fallback;
  return base.toLowerCase().endsWith(".pdf") ? base.slice(0, 120) : `${base.slice(0, 116)}.pdf`;
}

export const contractPdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CONTRACT_PDF_BYTES, files: 1 },
});

export const avatarImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
});

export function withSingleFileUpload(
  middleware: ReturnType<ReturnType<typeof multer>["single"]>,
  maxMbLabel: string
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    middleware(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          res.status(400).json({ error: `Ukuran file terlalu besar. Maksimal ${maxMbLabel}.` });
          return;
        }
        res.status(400).json({ error: "Gagal memproses unggahan file." });
        return;
      }
      next(err);
    });
  };
}
