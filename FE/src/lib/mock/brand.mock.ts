import type { ContractStatus } from "./types";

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
