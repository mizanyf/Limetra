import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const FE_SRC = path.resolve(__dirname, "../../../FE/src");

describe("FE Critical Regression & Contract Checks", () => {
  it("AuthSplitLayout memakai komponen <GoogleLogin /> bukan useGoogleLogin().credential", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "components/auth/AuthSplitLayout.tsx"),
      "utf8"
    );
    assert.ok(content.includes("<GoogleLogin"));
    assert.equal(content.includes("useGoogleLogin"), false);
  });

  it("verifikasi-email tidak memakai <script dangerouslySetInnerHTML>", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "app/verifikasi-email/page.tsx"),
      "utf8"
    );
    assert.equal(content.includes("dangerouslySetInnerHTML"), false);
    assert.ok(content.includes('status !== "success"'));
  });

  it("global-error.tsx merender <html> dan <body> sesuai spesifikasi Next.js App Router", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "app/global-error.tsx"),
      "utf8"
    );
    assert.ok(content.includes("<html"));
    assert.ok(content.includes("<body"));
  });

  it("takeover/page.tsx memetakan sender 'creator' ke 'kreator'", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "app/dashboard/campaigns/[id]/takeover/page.tsx"),
      "utf8"
    );
    assert.ok(content.includes('sender === "creator" || sender === "kreator"'));
  });

  it("KreatorPortalClient memiliki input askedAmount dan tidak mengirim currentOfferIdr sebagai penawaran kreator", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "components/kreator/KreatorPortalClient.tsx"),
      "utf8"
    );
    assert.ok(content.includes('id="kreator-asked-amount"'));
    assert.ok(content.includes("askedAmount: parsedAsked"));
    assert.equal(content.includes("askedAmount: currentOfferIdr"), false);
  });

  it("exportCsv.ts menetralkan prefix formula (=, +, -, @) untuk mencegah CSV Injection", () => {
    const content = fs.readFileSync(
      path.join(FE_SRC, "lib/exportCsv.ts"),
      "utf8"
    );
    assert.ok(content.includes("/^[=+\\-@\\t\\r]/"));
  });
});
