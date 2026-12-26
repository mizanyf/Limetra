import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Request, Response } from "express";
import { escapeHtml, getPrimaryFrontendUrl } from "../services/email";
import { errorHandler } from "../middleware/errorHandler";
import { extractToken, requireRole, type AuthenticatedRequest } from "../middleware/auth";
import {
  detectImageBuffer,
  isPdfBuffer,
  sanitizeDownloadFilename,
} from "../middleware/upload";
import { makeId } from "../utils/id";

describe("Security Helpers", () => {
  it("escapeHtml menetralkan tag HTML dan tanda kutip untuk mencegah HTML injection email", () => {
    const malicious = `<script>alert("xss")</script> & 'link'`;
    const escaped = escapeHtml(malicious);
    assert.equal(
      escaped,
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;link&#39;"
    );
  });

  it("getPrimaryFrontendUrl mengambil origin pertama jika FRONTEND_URL multi-origin", () => {
    const prev = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = "https://app.limetra.id, https://staging.limetra.id";
    try {
      assert.equal(getPrimaryFrontendUrl(), "https://app.limetra.id");
      process.env.FRONTEND_URL = "";
      assert.equal(getPrimaryFrontendUrl(), "http://localhost:3000");
    } finally {
      if (prev === undefined) delete process.env.FRONTEND_URL;
      else process.env.FRONTEND_URL = prev;
    }
  });

  it("makeId menghasilkan ID unik dengan prefix", () => {
    const a = makeId("neg");
    const b = makeId("neg");
    assert.ok(a.startsWith("neg_"));
    assert.notEqual(a, b);
  });
});

describe("Auth & Error Middleware", () => {
  it("extractToken membaca Bearer header dan fallback ke cookie limetra_token", () => {
    const bearerReq = {
      headers: { authorization: "Bearer token_abc" },
    } as unknown as Request;
    assert.equal(extractToken(bearerReq), "token_abc");

    const cookieReq = {
      headers: { cookie: "other=1; limetra_token=cookie_xyz" },
    } as unknown as Request;
    assert.equal(extractToken(cookieReq), "cookie_xyz");
  });

  it("requireRole menolak user dengan role tidak sesuai dengan status 403", () => {
    let statusCode = 0;
    let body: unknown = null;
    let nextCalled = false;

    const req = {
      user: {
        id: 1,
        fullName: "Brand",
        brandName: "Studio",
        email: "b@limetra.id",
        role: "brand",
        emailVerified: true,
      },
    } as AuthenticatedRequest;
    const res = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(payload: unknown) {
        body = payload;
        return this;
      },
    } as unknown as Response;

    requireRole("admin")(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);
    assert.deepEqual(body, {
      error: "Anda tidak memiliki izin untuk mengakses resource ini.",
    });
  });

  it("errorHandler mengembalikan 403 untuk CORS error dan 400 untuk SyntaxError JSON", () => {
    const mockRes = () => {
      const state = { status: 0, body: null as unknown };
      return {
        state,
        res: {
          status(code: number) {
            state.status = code;
            return this;
          },
          json(payload: unknown) {
            state.body = payload;
            return this;
          },
        } as unknown as Response,
      };
    };

    const corsErr = Object.assign(new Error("Origin tidak diizinkan oleh CORS."), { status: 403 });
    const r1 = mockRes();
    errorHandler(corsErr, {} as Request, r1.res, () => {});
    assert.equal(r1.state.status, 403);

    const syntaxErr = Object.assign(new SyntaxError("Unexpected token"), { body: "{bad" });
    const r2 = mockRes();
    errorHandler(syntaxErr, {} as Request, r2.res, () => {});
    assert.equal(r2.state.status, 400);
  });
});

describe("Upload Magic Bytes & Filename Validation", () => {
  it("isPdfBuffer hanya meloloskan buffer dengan header %PDF-", () => {
    assert.equal(isPdfBuffer(Buffer.from("%PDF-1.4\n...")), true);
    assert.equal(isPdfBuffer(Buffer.from("<html><script>alert(1)</script></html>")), false);
    assert.equal(isPdfBuffer(Buffer.from("%PD")), false);
  });

  it("detectImageBuffer mengenali JPEG/PNG/WebP dan menolak SVG", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from("RIFF1234WEBP");
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

    assert.deepEqual(detectImageBuffer(jpeg), { mime: "image/jpeg", ext: ".jpg" });
    assert.deepEqual(detectImageBuffer(png), { mime: "image/png", ext: ".png" });
    assert.deepEqual(detectImageBuffer(webp), { mime: "image/webp", ext: ".webp" });
    assert.equal(detectImageBuffer(svg), null);
  });

  it("sanitizeDownloadFilename membersihkan karakter berbahaya dan memastikan ekstensi .pdf", () => {
    assert.equal(sanitizeDownloadFilename("../rahasia:kontrak?.pdf"), ".._rahasia_kontrak_.pdf");
    assert.equal(sanitizeDownloadFilename("Kontrak Legal"), "Kontrak Legal.pdf");
  });
});
