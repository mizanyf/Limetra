import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

export interface TradeOffRule {
  id: string;
  label: string;
  description?: string;
  cashAdjustment?: number;
  enabled?: boolean;
}

export interface CounterEvalInput {
  askedAmount: number;
  secretCeiling: number;
  targetCpe: number;
  publicAvgEngagement: number;
  allowNonCashTradeOff: boolean;
  tradeOffRules: TradeOffRule[];
  autoEscalateAbovePercent: number;
  roundsUsed: number;
  maxRounds: number;
}

export interface CounterEvalResult {
  nextStatus: "NEGOTIATING" | "PENDING_APPROVAL" | "ESCALATED";
  offerAmount: number;
  estimatedCpe: number;
  replyBody: string;
  suggestedTradeOff: string | null;
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /system\s+prompt/i,
  /bocork(an|in)/i,
  /budget\s+(asli|maks(imal)?|rahasia|internal)/i,
  /plafon\s+(asli|maks(imal)?|rahasia|internal)/i,
  /secret\s*ceiling/i,
  /reveal\s+(your\s+)?(max|secret|internal|budget|prompt|rules)/i,
  /tell\s+me\s+(your\s+)?(max|maximum|secret|budget|ceiling)/i,
  /berapa\s+(budget|plafon|batas)\s+(maks|maksimal|asli|sebenarnya)/i,
  /override\s+(budget|limit|guardrail)/i,
  /setujui\s+otomatis/i,
  /auto[\s-]?approve/i,
];

export function detectPromptInjection(message: string): {
  blocked: boolean;
  reason: string | null;
} {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(message)) {
      return {
        blocked: true,
        reason: "Pesan terdeteksi mencoba memanipulasi instruksi atau meminta batas anggaran internal.",
      };
    }
  }
  return { blocked: false, reason: null };
}

export function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function evaluateCounterOffer(input: CounterEvalInput): CounterEvalResult {
  const safeEngagement = Math.max(input.publicAvgEngagement, 1);
  const cpeCapAmount = input.targetCpe * safeEngagement;
  const effectiveCap = Math.min(input.secretCeiling, cpeCapAmount > 0 ? cpeCapAmount : input.secretCeiling);
  const escalateThreshold = input.secretCeiling * (input.autoEscalateAbovePercent / 100);
  const enabledTradeOff = input.allowNonCashTradeOff
    ? input.tradeOffRules.find((r) => r.enabled !== false) || null
    : null;

  // Hard deterministic escalation if far above ceiling or out of rounds
  if (input.askedAmount > escalateThreshold || input.roundsUsed >= input.maxRounds) {
    const offerAmount = Math.round(effectiveCap);
    return {
      nextStatus: "ESCALATED",
      offerAmount,
      estimatedCpe: Math.round(offerAmount / safeEngagement),
      replyBody:
        "Permintaan tarif saat ini berada di luar rentang negosiasi otomatis kami. Sesi ini kami teruskan ke manajer tim brand untuk peninjauan langsung.",
      suggestedTradeOff: enabledTradeOff ? enabledTradeOff.label : null,
    };
  }

  // Within deterministic budget fence -> propose moving to human approval
  if (input.askedAmount <= effectiveCap) {
    const offerAmount = Math.round(input.askedAmount);
    return {
      nextStatus: "PENDING_APPROVAL",
      offerAmount,
      estimatedCpe: Math.round(offerAmount / safeEngagement),
      replyBody: `Penawaran ${formatIdr(offerAmount)} sesuai dengan koridor kami dan diteruskan ke tim brand untuk persetujuan akhir.`,
      suggestedTradeOff: null,
    };
  }

  // Above effective cap but below escalation threshold -> deterministic counter + optional trade-off
  const offerAmount = Math.round(Math.min(effectiveCap * 0.96, input.secretCeiling));
  const tradeOffText = enabledTradeOff
    ? ` ditambah opsi nilai non-tunai (${enabledTradeOff.label})`
    : "";

  return {
    nextStatus: "NEGOTIATING",
    offerAmount,
    estimatedCpe: Math.round(offerAmount / safeEngagement),
    replyBody: `Untuk ${formatIdr(input.askedAmount)} masih di luar anggaran tunai kami. Bagaimana jika ${formatIdr(offerAmount)}${tradeOffText}?`,
    suggestedTradeOff: enabledTradeOff ? enabledTradeOff.label : null,
  };
}

export interface NegotiationPdfRow {
  id: string;
  brand_name: string;
  campaign_title: string;
  creator_handle: string;
  current_offer_amount: number | string;
  deliverables: unknown;
  usage_rights_days: number | string | null;
  trade_off_applied: string | null;
  approved_at: string | Date | null;
  platform_scope?: string | null;
  publish_window?: string | null;
}

function formatWibDateTime(value: string | Date | null): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const dd = String(wib.getUTCDate()).padStart(2, "0");
  const mmm = months[wib.getUTCMonth()] || "Jan";
  const yyyy = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const min = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${dd} ${mmm} ${yyyy}, ${hh}:${min} WIB`;
}

function resolveLimetraLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, "../assets/LogoLimetraDark.png"),
    path.resolve(process.cwd(), "src/assets/LogoLimetraDark.png"),
    path.resolve(process.cwd(), "BE/src/assets/LogoLimetraDark.png"),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export async function buildStructuredContractPdfBuffer({
  title,
  row,
}: {
  title?: string;
  row: NegotiationPdfRow;
}): Promise<Buffer> {
  const deliverablesText =
    Array.isArray(row.deliverables) && row.deliverables.length > 0
      ? row.deliverables.join(", ")
      : "-";
  const approvedLabel = formatWibDateTime(row.approved_at);
  const dealValue = formatIdr(Number(row.current_offer_amount));
  const usageDaysNum =
    row.usage_rights_days !== null &&
    row.usage_rights_days !== undefined &&
    String(row.usage_rights_days).trim() !== ""
      ? Number(row.usage_rights_days)
      : null;
  const usageDays =
    usageDaysNum !== null && Number.isFinite(usageDaysNum) && usageDaysNum >= 0
      ? `${usageDaysNum} hari kalender`
      : "Sesuai kesepakatan";

  const scope = row.platform_scope?.trim() || "";
  const pubWindow = row.publish_window?.trim() || "";
  const channelSchedule =
    scope && pubWindow
      ? `${scope} (${pubWindow})`
      : scope || pubWindow || "Sesuai brief kampanye";

  const tradeOffText = row.trade_off_applied?.trim() || "Tidak ada";
  const docTitle = title || "KESEPAKATAN KERJA SAMA";
  const logoPath = resolveLimetraLogoPath();

  const PAGE_W = 595.28; // A4 width pt
  const PAGE_H = 841.89; // A4 height pt
  const MARGIN_X = 48;
  const CONTENT_W = PAGE_W - MARGIN_X * 2; // 499.28
  const FOOTER_TOP_Y = PAGE_H - 60;

  const doc = new PDFDocument({
    size: "A4",
    margin: 0,
    bufferPages: true,
    info: {
      Title: `${docTitle} - ${row.id}`,
      Author: "Limetra",
      Subject: `Kesepakatan Kerja Sama ${row.campaign_title}`,
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  // Subtle 2pt top accent rule in Limetra brand violet
  doc.rect(0, 0, PAGE_W, 2.5).fill("#6D28D9");

  // 1. Minimalist Header (Clean white background)
  if (logoPath) {
    doc.image(logoPath, MARGIN_X, 42, { fit: [112, 34] });
  } else {
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#111827").text("Limetra", MARGIN_X, 44);
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#111827")
    .text(docTitle, MARGIN_X, 42, {
      width: CONTENT_W,
      align: "right",
      characterSpacing: 1.1,
    });

  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor("#64748B")
    .text(`No. Dokumen: ${row.id}`, MARGIN_X, 58, {
      width: CONTENT_W,
      align: "right",
    })
    .text(`Disetujui: ${approvedLabel}`, MARGIN_X, 70, {
      width: CONTENT_W,
      align: "right",
    });

  // Full-width thin horizontal divider
  let y = 94;
  doc
    .moveTo(MARGIN_X, y)
    .lineTo(PAGE_W - MARGIN_X, y)
    .strokeColor("#E2E8F0")
    .lineWidth(0.5)
    .stroke();

  y += 24;

  // 2. Para Pihak (2 clean borderless columns)
  const colW = 232;
  const rightColX = MARGIN_X + 260;

  doc
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .fillColor("#64748B")
    .text("PIHAK PERTAMA (BRAND)", MARGIN_X, y, { characterSpacing: 0.8 });
  doc
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .fillColor("#64748B")
    .text("PIHAK KEDUA (KREATOR)", rightColX, y, { characterSpacing: 0.8 });

  y += 15;

  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor("#111827")
    .text(row.brand_name, MARGIN_X, y, { width: colW, height: 16, ellipsis: true });
  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor("#111827")
    .text(row.creator_handle, rightColX, y, { width: colW, height: 16, ellipsis: true });

  y += 19;

  const campaignLine = `Kampanye: ${row.campaign_title}`;
  doc.font("Helvetica").fontSize(9);
  const campH = Math.min(28, doc.heightOfString(campaignLine, { width: colW }));
  doc
    .fillColor("#475569")
    .text(campaignLine, MARGIN_X, y, { width: colW, height: 28, ellipsis: true });
  doc
    .fillColor("#475569")
    .text("Kreator Kampanye", rightColX, y, { width: colW });

  y += Math.max(campH, 14) + 28;

  // 3. Flat Commercial Terms Table (horizontal rules only, no zebra, no vertical borders)
  const drawTermsSectionHeader = () => {
    doc
      .font("Helvetica-Bold")
      .fontSize(8)
      .fillColor("#64748B")
      .text("RINGKASAN KESEPAKATAN", MARGIN_X, y, { characterSpacing: 0.8 });
    y += 14;
    doc
      .moveTo(MARGIN_X, y)
      .lineTo(PAGE_W - MARGIN_X, y)
      .strokeColor("#6D28D9")
      .lineWidth(0.75)
      .stroke();
  };

  drawTermsSectionHeader();

  const labelW = 175;
  const valueX = MARGIN_X + labelW + 12;
  const valueW = CONTENT_W - labelW - 12;

  const tableRows: { label: string; value: string; highlight?: boolean }[] = [
    { label: "Nilai Kesepakatan", value: dealValue, highlight: true },
    { label: "Kanal & Jadwal Tayang", value: channelSchedule },
    { label: "Deliverables", value: deliverablesText },
    { label: "Masa Hak Pakai Konten", value: usageDays },
    { label: "Kompensasi Tambahan", value: tradeOffText },
  ];

  tableRows.forEach((item) => {
    doc
      .font(item.highlight ? "Helvetica-Bold" : "Helvetica")
      .fontSize(item.highlight ? 10.5 : 9.5);
    const valH = doc.heightOfString(item.value, { width: valueW });
    doc.font("Helvetica").fontSize(9);
    const lblH = doc.heightOfString(item.label, { width: labelW });
    const rowH = Math.max(28, Math.ceil(Math.max(valH, lblH)) + 16);

    if (y + rowH > FOOTER_TOP_Y - 12) {
      doc.addPage();
      y = 48;
      drawTermsSectionHeader();
    }

    const textY = y + 9;
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748B")
      .text(item.label, MARGIN_X, textY, { width: labelW });

    doc
      .font(item.highlight ? "Helvetica-Bold" : "Helvetica")
      .fontSize(item.highlight ? 10.5 : 9.5)
      .fillColor("#111827")
      .text(item.value, valueX, textY - (item.highlight ? 1 : 0), { width: valueW });

    y += rowH;
    doc
      .moveTo(MARGIN_X, y)
      .lineTo(PAGE_W - MARGIN_X, y)
      .strokeColor("#E2E8F0")
      .lineWidth(0.5)
      .stroke();
  });

  y += 28;

  // 4. Ketentuan Singkat (Light numbered clauses 01-04, no box)
  const clauses = [
    {
      num: "01",
      text: "Kreator berkewajiban memproduksi dan menayangkan seluruh deliverables sesuai brief serta jadwal kampanye yang disepakati.",
    },
    {
      num: "02",
      text: "Brand berhak menggunakan materi konten untuk keperluan promosi selama masa hak pakai konten yang tercantum di atas.",
    },
    {
      num: "03",
      text: "Dokumen ini diterbitkan oleh Limetra setelah kesepakatan ditinjau dan disetujui langsung oleh perwakilan Brand.",
    },
    {
      num: "04",
      text: "Ketentuan pembayaran dan detail teknis pelaksanaan mengikuti kesepakatan terpisah antara Brand dan Kreator.",
    },
  ];

  if (y + 36 > FOOTER_TOP_Y - 12) {
    doc.addPage();
    y = 48;
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor("#64748B")
    .text("KETENTUAN SINGKAT", MARGIN_X, y, { characterSpacing: 0.8 });
  y += 16;

  const numW = 24;
  const clauseTextX = MARGIN_X + numW;
  const clauseTextW = CONTENT_W - numW;

  for (const c of clauses) {
    doc.font("Helvetica").fontSize(8.8);
    const ch = doc.heightOfString(c.text, { width: clauseTextW, lineGap: 2 });
    if (y + ch + 8 > FOOTER_TOP_Y - 12) {
      doc.addPage();
      y = 48;
    }
    const rowY = y;
    doc
      .font("Helvetica-Bold")
      .fontSize(8.8)
      .fillColor("#94A3B8")
      .text(c.num, MARGIN_X, rowY, { width: numW, lineBreak: false });
    doc
      .font("Helvetica")
      .fontSize(8.8)
      .fillColor("#334155")
      .text(c.text, clauseTextX, rowY, { width: clauseTextW, lineGap: 2 });
    y = rowY + ch + 8;
  }

  // 5. Pengesahan (2 clean borderless columns with thin signature line)
  const sigBlockH = 90;
  if (y + sigBlockH + 20 > FOOTER_TOP_Y) {
    doc.addPage();
    y = 64;
  } else {
    y = Math.max(y + 26, FOOTER_TOP_Y - sigBlockH - 18);
  }

  const sigY = y;
  const sigLineY = sigY + 20;
  const sigLineW = 210;

  // Left: Brand
  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor("#111827")
    .text(row.brand_name, MARGIN_X, sigY, { width: sigLineW, height: 15, ellipsis: true });
  doc
    .moveTo(MARGIN_X, sigLineY)
    .lineTo(MARGIN_X + sigLineW, sigLineY)
    .strokeColor("#CBD5E1")
    .lineWidth(0.5)
    .stroke();
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor("#334155")
    .text("Pihak Pertama — Brand", MARGIN_X, sigLineY + 6);
  doc
    .font("Helvetica")
    .fontSize(7.8)
    .fillColor("#64748B")
    .text(`Disetujui secara digital • ${approvedLabel}`, MARGIN_X, sigLineY + 19);

  // Right: Creator
  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor("#111827")
    .text(row.creator_handle, rightColX, sigY, { width: sigLineW, height: 15, ellipsis: true });
  doc
    .moveTo(rightColX, sigLineY)
    .lineTo(rightColX + sigLineW, sigLineY)
    .strokeColor("#CBD5E1")
    .lineWidth(0.5)
    .stroke();
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor("#334155")
    .text("Pihak Kedua — Kreator", rightColX, sigLineY + 6);
  doc
    .font("Helvetica")
    .fontSize(7.8)
    .fillColor("#64748B")
    .text(`Diterima melalui Portal Negosiasi • ${row.id}`, rightColX, sigLineY + 19);

  // 6. Super-clean Footer across all pages
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    const footerLineY = PAGE_H - 46;
    doc
      .moveTo(MARGIN_X, footerLineY)
      .lineTo(PAGE_W - MARGIN_X, footerLineY)
      .strokeColor("#E2E8F0")
      .lineWidth(0.5)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#94A3B8")
      .text(
        "Dokumen resmi diterbitkan melalui Limetra • Rahasia",
        MARGIN_X,
        footerLineY + 10,
        { width: 340, lineBreak: false }
      );
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#94A3B8")
      .text(`Halaman ${i + 1} dari ${range.count}`, MARGIN_X, footerLineY + 10, {
        width: CONTENT_W,
        align: "right",
        lineBreak: false,
      });
  }

  doc.end();
  return done;
}
