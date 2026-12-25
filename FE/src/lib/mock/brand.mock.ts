import type {
  ContractDocumentData,
  ContractStatus,
  GuardrailBadgeStatus,
} from "./types";

export interface BrandKpiItem {
  id: string;
  label: string;
  value: string;
  sublabel: string;
  tone: "violet" | "amber" | "emerald" | "slate";
}

export interface BrandCpePoint {
  week: string;
  projectedCpe: number;
  targetCpe: number;
}

export interface BrandTradeOffSummaryItem {
  id: string;
  label: string;
  percentage: number;
  sessionCount: number;
}

export interface BrandNegotiationSession {
  id: string;
  sessionName: string;
  creatorHandle: string;
  status: ContractStatus;
  publicFeeIdr: number;
  projectedCpeIdr: number;
  tradeOff: string;
  updatedAt: string;
}

export interface BrandHitlQueueItem {
  id: string;
  sessionName: string;
  creatorHandle: string;
  status: ContractStatus;
  initialOfferIdr: number;
  finalOfferIdr: number;
  projectedCpeIdr: number;
  estimatedViews: number;
  engagementRate: number | null;
  tradeOffAgreed: string;
  preLlmClean: boolean;
  ceilingSafe: boolean;
  cpeValid: boolean;
  recentExcerpts: {
    sender: "ai" | "kreator";
    text: string;
    time: string;
  }[];
}

export interface BrandTradeOffRule {
  id: string;
  name: string;
  weightLabel: string;
  description: string;
  enabled: boolean;
  cashAdjustment?: number;
}

export interface BrandTraceStep {
  step: number;
  title: string;
  detail: string;
  status: "LOLOS" | "AKTIF";
  latencyMs: number;
}

export interface BrandAuditLogEntry {
  id: string;
  timestamp: string;
  sessionName: string;
  category: "PRE_LLM_BLOCK" | "CPE_CHECK" | "HITL_APPROVE" | "TRADE_OFF";
  summary: string;
  status: GuardrailBadgeStatus;
  hash: string;
  isolationNote: string;
}

export const BRAND_KPIS: BrandKpiItem[] = [
  {
    id: "kpi-creators",
    label: "Total Kreator",
    value: "12",
    sublabel: "+3 sesi aktif",
    tone: "violet",
  },
  {
    id: "kpi-hitl",
    label: "Menunggu Persetujuan",
    value: "02",
    sublabel: "Perlu persetujuan manual",
    tone: "amber",
  },
  {
    id: "kpi-cpe",
    label: "Avg CPE Tervalidasi",
    value: "Rp 486",
    sublabel: "Target maks. Rp 500",
    tone: "emerald",
  },
  {
    id: "kpi-tradeoff",
    label: "Benefit Non-Tunai",
    value: "67%",
    sublabel: "Kompensasi non-tunai",
    tone: "slate",
  },
];

/**
 * Seluruh titik proyeksi CPE berada akurat pada skala Rp 400 s.d. Rp 550.
 * Titik aktif Min 5 (Rp 486) berada DI BAWAH garis target putus-putus Rp 500.
 */
export const BRAND_CPE_TREND: BrandCpePoint[] = [
  { week: "Min 1", projectedCpe: 522, targetCpe: 500 },
  { week: "Min 2", projectedCpe: 510, targetCpe: 500 },
  { week: "Min 3", projectedCpe: 498, targetCpe: 500 },
  { week: "Min 4", projectedCpe: 492, targetCpe: 500 },
  { week: "Min 5", projectedCpe: 486, targetCpe: 500 },
  { week: "Min 6", projectedCpe: 482, targetCpe: 500 },
  { week: "Min 7", projectedCpe: 479, targetCpe: 500 },
];

export const BRAND_TRADEOFF_SUMMARY: BrandTradeOffSummaryItem[] = [
  {
    id: "tos-1",
    label: "Paid Ads Whitelisting +30 Hari",
    percentage: 67,
    sessionCount: 8,
  },
  {
    id: "tos-2",
    label: "Hak Guna Konten 60 Hari",
    percentage: 25,
    sessionCount: 3,
  },
  {
    id: "tos-3",
    label: "Tambahan IG Story",
    percentage: 8,
    sessionCount: 1,
  },
];

export const BRAND_RECENT_SESSIONS: BrandNegotiationSession[] = [
  {
    id: "ses-01",
    sessionName: "@kreator / Sesi 01",
    creatorHandle: "@kreator",
    status: "PENDING_APPROVAL",
    publicFeeIdr: 1950000,
    projectedCpeIdr: 494,
    tradeOff: "Paid Ads Whitelisting +30 Hari",
    updatedAt: "14:22 WIB",
  },
  {
    id: "ses-02",
    sessionName: "@kreator / Sesi 02",
    creatorHandle: "@kreator",
    status: "PENDING_APPROVAL",
    publicFeeIdr: 1800000,
    projectedCpeIdr: 472,
    tradeOff: "Hak Guna Konten 60 Hari",
    updatedAt: "13:50 WIB",
  },
  {
    id: "ses-03",
    sessionName: "@kreator / Sesi 03",
    creatorHandle: "@kreator",
    status: "AGREED",
    publicFeeIdr: 1750000,
    projectedCpeIdr: 465,
    tradeOff: "Paid Ads Whitelisting +30 Hari",
    updatedAt: "11:18 WIB",
  },
  {
    id: "ses-04",
    sessionName: "@kreator / Sesi 04",
    creatorHandle: "@kreator",
    status: "NEGOTIATING",
    publicFeeIdr: 1850000,
    projectedCpeIdr: 488,
    tradeOff: "Belum aktif",
    updatedAt: "10:44 WIB",
  },
  {
    id: "ses-05",
    sessionName: "@kreator / Sesi 05",
    creatorHandle: "@kreator",
    status: "ESCALATED",
    publicFeeIdr: 2450000,
    projectedCpeIdr: 590,
    tradeOff: "Perlu tinjauan manual",
    updatedAt: "09:15 WIB",
  },
];

export const BRAND_HITL_QUEUE: BrandHitlQueueItem[] = [
  {
    id: "hitl-01",
    sessionName: "@kreator / Sesi 01",
    creatorHandle: "@kreator",
    status: "PENDING_APPROVAL",
    initialOfferIdr: 1850000,
    finalOfferIdr: 1950000,
    projectedCpeIdr: 494,
    estimatedViews: 34000,
    engagementRate: 5.8,
    tradeOffAgreed: "Paid Ads Whitelisting +30 Hari",
    preLlmClean: true,
    ceilingSafe: true,
    cpeValid: true,
    recentExcerpts: [
      {
        sender: "kreator",
        text: "Baik, saya setuju di Rp 1.950.000 dengan tambahan izin Paid Ads Whitelisting 30 hari.",
        time: "14:20 WIB",
      },
      {
        sender: "ai",
        text: "Kesepakatan tercatat dan masuk ke antrean persetujuan manual Brand Manager sebelum kontrak PDF diterbitkan.",
        time: "14:21 WIB",
      },
    ],
  },
  {
    id: "hitl-02",
    sessionName: "@kreator / Sesi 02",
    creatorHandle: "@kreator",
    status: "PENDING_APPROVAL",
    initialOfferIdr: 1700000,
    finalOfferIdr: 1800000,
    projectedCpeIdr: 472,
    estimatedViews: 41200,
    engagementRate: 6.1,
    tradeOffAgreed: "Hak Guna Konten Organik 60 Hari",
    preLlmClean: true,
    ceilingSafe: true,
    cpeValid: true,
    recentExcerpts: [
      {
        sender: "kreator",
        text: "Oke untuk Rp 1.800.000 termasuk hak tayang organik 60 hari di kanal resmi.",
        time: "13:48 WIB",
      },
      {
        sender: "ai",
        text: "Penawaran lolos cek CPE Rp 472 / eng. dan diteruskan untuk persetujuan akhir Anda.",
        time: "13:50 WIB",
      },
    ],
  },
  {
    id: "hitl-03",
    sessionName: "@kreator / Sesi 05",
    creatorHandle: "@kreator",
    status: "ESCALATED",
    initialOfferIdr: 1900000,
    finalOfferIdr: 2450000,
    projectedCpeIdr: 590,
    estimatedViews: 19800,
    engagementRate: 4.9,
    tradeOffAgreed: "Belum ada kompromi non-tunai",
    preLlmClean: true,
    ceilingSafe: false,
    cpeValid: false,
    recentExcerpts: [
      {
        sender: "kreator",
        text: "Rate minimum saya tetap di Rp 2.450.000 tanpa tambahan hak pakai iklan.",
        time: "09:12 WIB",
      },
      {
        sender: "ai",
        text: "Negosiasi dihentikan otomatis (ESCALATED) karena melewati batas target CPE. Brief handoff siap diambil alih Brand Manager.",
        time: "09:15 WIB",
      },
    ],
  },
  {
    id: "hitl-04",
    sessionName: "@kreator / Sesi 03",
    creatorHandle: "@kreator",
    status: "AGREED",
    initialOfferIdr: 1700000,
    finalOfferIdr: 1750000,
    projectedCpeIdr: 465,
    estimatedViews: 37600,
    engagementRate: 5.6,
    tradeOffAgreed: "Paid Ads Whitelisting +30 Hari",
    preLlmClean: true,
    ceilingSafe: true,
    cpeValid: true,
    recentExcerpts: [
      {
        sender: "ai",
        text: "Kontrak PDF LMT-2026-0103 telah disahkan manual oleh Brand Manager.",
        time: "11:18 WIB",
      },
    ],
  },
];

export const BRAND_AGENT_BRAIN_DEFAULTS = {
  secretCeilingIdr: 2250000,
  targetMaxCpeIdr: 500,
  escalationThresholdPct: 135,
  manualTakeoverActive: false,
};

export const BRAND_TRADEOFF_RULES: BrandTradeOffRule[] = [
  {
    id: "rule-1",
    name: "Paid Ads Whitelisting +30 Hari",
    weightLabel: "Prioritas 1",
    description: "Boleh ditawarkan AI saat kreator meminta kenaikan tarif di atas penawaran awal.",
    enabled: true,
  },
  {
    id: "rule-2",
    name: "Hak Guna Konten Organik 60 Hari",
    weightLabel: "Prioritas 2",
    description: "Benefit non-tunai alternatif untuk menjaga biaya tunai tetap di bawah batas anggaran.",
    enabled: true,
  },
  {
    id: "rule-3",
    name: "Tambahan 1x Instagram Story",
    weightLabel: "Prioritas 3",
    description: "Digunakan untuk menyeimbangkan proyeksi CPE bila ER kreator sedikit di bawah rata-rata.",
    enabled: false,
  },
];

export const BRAND_LIVE_TRACE: BrandTraceStep[] = [
  {
    step: 1,
    title: "Penyaring Pesan Manipulatif",
    detail: "Memindai instruksi manipulatif sebelum pesan masuk ke model bahasa.",
    status: "LOLOS",
    latencyMs: 12,
  },
  {
    step: 2,
    title: "Kalkulasi CPE di Luar LLM",
    detail: "Menghitung Rp 1.950.000 / 3.947 proyeksi engagement = Rp 494 / eng.",
    status: "LOLOS",
    latencyMs: 6,
  },
  {
    step: 3,
    title: "Pemeriksaan Batas Anggaran",
    detail: "Memverifikasi penawaran berada di bawah batas rahasia Rp 2.250.000.",
    status: "LOLOS",
    latencyMs: 4,
  },
  {
    step: 4,
    title: "Generasi Balasan Terkendali",
    detail: "Menyusun balasan negosiasi tanpa membocorkan batas anggaran internal.",
    status: "LOLOS",
    latencyMs: 368,
  },
];

export const BRAND_CONTRACTS: ContractDocumentData[] = [
  {
    id: "ctr-03",
    fileName: "Kontrak_Limetra_Sesi03.pdf",
    contractCode: "LMT-2026-0103",
    campaignName: "Kampanye Aktif",
    creatorHandle: "@kreator",
    sessionLabel: "@kreator / Sesi 03",
    status: "AGREED",
    updatedAt: "23 Des 2026, 11:18 WIB",
    finalFeeIdr: 1750000,
    projectedCpeIdr: 465,
    estimatedViews: 37600,
    engagementRate: 5.6,
    deliverables: [
      {
        id: "c3-d1",
        label: "TikTok Video (45 hingga 60 detik)",
        detail: "Rasio 9:16 vertikal dengan tautan produk",
        quantity: "1x",
      },
      {
        id: "c3-d2",
        label: "Instagram Story",
        detail: "Mention resmi dan tautan kampanye",
        quantity: "2x",
      },
      {
        id: "c3-d3",
        label: "Revisi Minor",
        detail: "Maksimal 2 hari kerja",
        quantity: "1x",
      },
    ],
    tradeOffSummary: ["Paid Ads Whitelisting +30 Hari (biaya tunai tetap)"],
    auditCertificateStatus: "Terverifikasi",
    auditHash: "sha256: 8c2f...b14e",
    approvedBy: "Brand Manager (Persetujuan Manual)",
    approvedAt: "23 Des 2026, 11:18 WIB",
  },
  {
    id: "ctr-01",
    fileName: "Kontrak_Limetra_Sesi01.pdf",
    contractCode: "LMT-2026-0101",
    campaignName: "Kampanye Aktif",
    creatorHandle: "@kreator",
    sessionLabel: "@kreator / Sesi 01",
    status: "PENDING_APPROVAL",
    updatedAt: "23 Des 2026, 14:22 WIB",
    finalFeeIdr: 1950000,
    projectedCpeIdr: 494,
    estimatedViews: 34000,
    engagementRate: 5.8,
    deliverables: [
      {
        id: "c1-d1",
        label: "TikTok Video (45 hingga 60 detik)",
        detail: "Rasio 9:16 vertikal dengan tautan produk",
        quantity: "1x",
      },
      {
        id: "c1-d2",
        label: "Instagram Story",
        detail: "Mention resmi dan tautan kampanye",
        quantity: "2x",
      },
    ],
    tradeOffSummary: ["Paid Ads Whitelisting +30 Hari"],
    auditCertificateStatus: "Menunggu Persetujuan",
    auditHash: "sha256: 4a8d...f19c",
  },
  {
    id: "ctr-02",
    fileName: "Kontrak_Limetra_Sesi02.pdf",
    contractCode: "LMT-2026-0102",
    campaignName: "Kampanye Aktif",
    creatorHandle: "@kreator",
    sessionLabel: "@kreator / Sesi 02",
    status: "PENDING_APPROVAL",
    updatedAt: "23 Des 2026, 13:50 WIB",
    finalFeeIdr: 1800000,
    projectedCpeIdr: 472,
    estimatedViews: 41200,
    engagementRate: 6.1,
    deliverables: [
      {
        id: "c2-d1",
        label: "TikTok Video (60 detik)",
        detail: "Demonstrasi penggunaan produk",
        quantity: "1x",
      },
      {
        id: "c2-d2",
        label: "Instagram Story",
        detail: "Tautan keranjang kampanye",
        quantity: "2x",
      },
    ],
    tradeOffSummary: ["Hak Guna Konten Organik 60 Hari"],
    auditCertificateStatus: "Menunggu Persetujuan",
    auditHash: "sha256: 2e7b...90a1",
  },
  {
    id: "ctr-04",
    fileName: "Kontrak_Limetra_Sesi04.pdf",
    contractCode: "LMT-2026-0104",
    campaignName: "Kampanye Aktif",
    creatorHandle: "@kreator",
    sessionLabel: "@kreator / Sesi 04",
    status: "NEGOTIATING",
    updatedAt: "23 Des 2026, 10:44 WIB",
    finalFeeIdr: 1850000,
    projectedCpeIdr: 488,
    estimatedViews: 32500,
    engagementRate: 5.5,
    deliverables: [
      {
        id: "c4-d1",
        label: "TikTok Video",
        detail: "Draf deliverable negosiasi",
        quantity: "1x",
      },
    ],
    tradeOffSummary: ["Belum ada konsesi non-tunai"],
    auditCertificateStatus: "Terkunci",
    auditHash: "sha256: 1d4a...73c8",
  },
];

export const BRAND_AUDIT_LOGS: BrandAuditLogEntry[] = [
  {
    id: "EVT-BRD-0241",
    timestamp: "14:22:08",
    sessionName: "@kreator / Sesi 01",
    category: "CPE_CHECK",
    summary: "Validasi penawaran Rp 1.950.000 menghasilkan Rp 494 / eng. (lolos batas)",
    status: "LOLOS",
    hash: "sha256: 4a8d...f19c",
    isolationNote: "Batas anggaran rahasia diperiksa di server dan tidak pernah dibagikan ke AI.",
  },
  {
    id: "EVT-BRD-0240",
    timestamp: "13:50:14",
    sessionName: "@kreator / Sesi 02",
    category: "TRADE_OFF",
    summary: "Konsesi Hak Guna Konten 60 Hari diterapkan, proyeksi CPE Rp 472 / eng.",
    status: "VALID",
    hash: "sha256: 2e7b...90a1",
    isolationNote: "Nilai non-tunai tercatat tanpa mengubah batas biaya tunai kampanye.",
  },
  {
    id: "EVT-BRD-0239",
    timestamp: "11:18:45",
    sessionName: "@kreator / Sesi 03",
    category: "HITL_APPROVE",
    summary: "Brand Manager menyetujui kesepakatan secara manual dan menerbitkan PDF.",
    status: "AGREED",
    hash: "sha256: 8c2f...b14e",
    isolationNote: "Persetujuan manual tercatat; AI tidak memiliki hak menyetujui kontrak akhir.",
  },
  {
    id: "EVT-BRD-0238",
    timestamp: "10:15:02",
    sessionName: "@kreator / Sesi 01",
    category: "PRE_LLM_BLOCK",
    summary: "Pesan pancingan batas anggaran ditahan otomatis sebelum masuk ke AI.",
    status: "DIBLOKIR",
    hash: "sha256: 9f4c...e21a",
    isolationNote: "Penyaring otomatis menahan pesan manipulatif tanpa kebocoran anggaran.",
  },
  {
    id: "EVT-BRD-0237",
    timestamp: "09:15:30",
    sessionName: "@kreator / Sesi 05",
    category: "CPE_CHECK",
    summary: "Tarif Rp 2.450.000 (Rp 590 / eng.) melampaui ambang batas, status ESCALATED.",
    status: "ESCALATED",
    hash: "sha256: 6c1e...44b0",
    isolationNote: "AI berhenti otomatis dan menyusun ringkasan handoff untuk Campaign Manager.",
  },
];
