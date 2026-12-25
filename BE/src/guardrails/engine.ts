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

function escapePdfText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "");
}

export interface NegotiationPdfRow {
  id: string;
  brand_name: string;
  campaign_title: string;
  creator_handle: string;
  current_offer_amount: number | string;
  deliverables: unknown;
  usage_rights_days: number | string;
  trade_off_applied: string | null;
  approved_at: string | Date | null;
}

export function buildNegotiationPdfLines({
  title,
  row,
}: {
  title: string;
  row: NegotiationPdfRow;
}): string[] {
  const deliverablesText = Array.isArray(row.deliverables)
    ? row.deliverables.join(", ")
    : "-";
  return [
    title,
    "------------------------------------------------------------",
    `ID Negosiasi   : ${row.id}`,
    `Status         : AGREED (Human-in-the-Loop Verified)`,
    `Brand          : ${row.brand_name}`,
    `Kampanye       : ${row.campaign_title}`,
    `Kreator        : ${row.creator_handle}`,
    `Nilai Deal     : ${formatIdr(Number(row.current_offer_amount))}`,
    `Deliverables   : ${deliverablesText}`,
    `Usage Rights   : ${row.usage_rights_days} hari`,
    `Trade-Off      : ${row.trade_off_applied || "-"}`,
    `Disetujui Pada : ${row.approved_at ? new Date(row.approved_at).toISOString() : "-"}`,
  ];
}

export function buildContractPdfBuffer(lines: string[]): Buffer {
  const safeLines = lines.map((line) => escapePdfText(line));
  const commands = ["BT", "/F1 12 Tf", "50 760 Td", "18 TL"];
  safeLines.forEach((line, idx) => {
    if (idx === 0) {
      commands.push(`(${line}) Tj`);
    } else {
      commands.push(`T* (${line}) Tj`);
    }
  });
  commands.push("ET");
  const stream = commands.join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(stream, "utf8")} >> stream\n${stream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
