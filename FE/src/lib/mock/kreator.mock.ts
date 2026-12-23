import type { ContractDocumentData, ContractStatus } from "./types";

/**
 * Data publik Portal Kreator (/negotiate/[token]).
 * Isolasi ketat: file ini TIDAK menyimpan plafon rahasia internal Brand.
 */

export interface KreatorChatMessage {
  id: string;
  sender: "ai" | "kreator" | "system";
  timestamp: string;
  text: string;
  offerCard?: {
    title: string;
    publicFeeIdr: number;
    projectedCpeIdr: number;
    tradeOffLabel?: string;
    statusLabel: string;
  };
  guardrailNote?: string;
}

export interface KreatorDeliverable {
  id: string;
  title: string;
  detail: string;
  icon: "video" | "image" | "check";
}

export interface KreatorTradeOffOption {
  id: string;
  title: string;
  description: string;
  impactLabel: string;
  cpeReliefIdr: number;
  enabled: boolean;
}

export interface KreatorSessionPublicData {
  token: string;
  campaignName: string;
  creatorHandle: string;
  status: ContractStatus;
  platformSummary: string;
  targetAudience: string;
  publishWindow: string;
  briefSummary: string;
  initialOfferIdr: number;
  currentOfferIdr: number;
  targetCpeMaxIdr: number;
  baseProjectedCpeIdr: number;
  estimatedViews: number;
  engagementRate: number;
  deliverables: KreatorDeliverable[];
  tradeOffOptions: KreatorTradeOffOption[];
  quickReplies: string[];
  messages: KreatorChatMessage[];
  agreedContract: ContractDocumentData;
}

export const KREATOR_MOCK_SESSION: KreatorSessionPublicData = {
  token: "demo",
  campaignName: "Campaign Aktif",
  creatorHandle: "@kreator",
  status: "NEGOTIATING",
  platformSummary: "TikTok & Instagram",
  targetAudience: "Gaya Hidup & Edukasi D2C",
  publishWindow: "14 Hari pasca-approval",
  briefSummary:
    "Ulasan autentik berdurasi ringkas dengan fokus manfaat harian dan ajakan diskusi di komentar.",
  initialOfferIdr: 1850000,
  currentOfferIdr: 1950000,
  targetCpeMaxIdr: 500,
  baseProjectedCpeIdr: 494,
  estimatedViews: 34000,
  engagementRate: 5.8,
  deliverables: [
    {
      id: "del-1",
      title: "1x TikTok Video (45 hingga 60 detik)",
      detail: "Rasio 9:16 vertikal, tautan produk di keranjang atau bio",
      icon: "video",
    },
    {
      id: "del-2",
      title: "2x Instagram Story",
      detail: "Menyertakan mention akun resmi dan tautan kampanye",
      icon: "image",
    },
    {
      id: "del-3",
      title: "1x Revisi Minor",
      detail: "Maksimal 2 hari kerja setelah draf pertama dikirim",
      icon: "check",
    },
  ],
  tradeOffOptions: [
    {
      id: "to-whitelisting",
      title: "Paid Ads Whitelisting +30 Hari",
      description:
        "Izin promosi konten melalui akun kreator selama 30 hari tanpa menaikkan biaya tunai.",
      impactLabel: "Nilai non-tunai aktif",
      cpeReliefIdr: 0,
      enabled: true,
    },
    {
      id: "to-usage",
      title: "Hak Guna Konten Organik 60 Hari",
      description:
        "Brand dapat menayangkan ulang konten di kanal organik resmi selama 60 hari.",
      impactLabel: "Optimalisasi CPE -Rp 12",
      cpeReliefIdr: 12,
      enabled: false,
    },
  ],
  quickReplies: [
    "Setujui Rp 1.950.000 + 30d Ads",
    "Ajukan Trade-Off",
    "Ubah Deliverable",
  ],
  messages: [
    {
      id: "msg-sys-1",
      sender: "system",
      timestamp: "10:12 WIB",
      text: "Sesi dimulai melalui Magic Link",
    },
    {
      id: "msg-ai-1",
      sender: "ai",
      timestamp: "10:12 WIB",
      text: "Halo @kreator. Berdasarkan metrik publik terbaru (34.000 views, ER 5,8%), berikut penawaran awal untuk Campaign Aktif.",
      offerCard: {
        title: "Penawaran Awal",
        publicFeeIdr: 1850000,
        projectedCpeIdr: 468,
        statusLabel: "Sesuai Target",
      },
    },
    {
      id: "msg-kr-1",
      sender: "kreator",
      timestamp: "10:14 WIB",
      text: "Untuk 1x TikTok Video, 2x IG Story, dan hak pakai iklan, saya mengajukan tarif Rp 2.100.000.",
    },
    {
      id: "msg-ai-2",
      sender: "ai",
      timestamp: "10:15 WIB",
      text: "Tarif Rp 2.100.000 melebihi target efisiensi kampanye (maksimal Rp 500 per interaksi). Kami dapat menaikkan penawaran ke Rp 1.950.000 dengan tambahan Paid Ads Whitelisting 30 Hari.",
      offerCard: {
        title: "Penawaran Terbaru",
        publicFeeIdr: 1950000,
        projectedCpeIdr: 494,
        tradeOffLabel: "+30 Hari Whitelisting",
        statusLabel: "Sesuai Target",
      },
    },
  ],
  agreedContract: {
    id: "ctr-demo-01",
    fileName: "Kontrak_Limetra_Sesi01.pdf",
    contractCode: "LMT-2026-0104",
    campaignName: "Campaign Aktif",
    creatorHandle: "@kreator",
    sessionLabel: "@kreator / Sesi 01",
    status: "AGREED",
    updatedAt: "23 Des 2026, 14:22 WIB",
    finalFeeIdr: 1950000,
    projectedCpeIdr: 494,
    estimatedViews: 34000,
    engagementRate: 5.8,
    deliverables: [
      {
        id: "cd-1",
        label: "TikTok Video (45 hingga 60 detik, 9:16)",
        detail: "Ulasan produk autentik dengan tautan kampanye",
        quantity: "1x",
      },
      {
        id: "cd-2",
        label: "Instagram Story",
        detail: "Mention akun resmi dan tautan produk",
        quantity: "2x",
      },
      {
        id: "cd-3",
        label: "Revisi Minor",
        detail: "Maksimal 2 hari kerja pasca-draf",
        quantity: "1x",
      },
    ],
    tradeOffSummary: ["Paid Ads Whitelisting +30 Hari (biaya tunai tetap)"],
    auditCertificateStatus: "Terverifikasi",
    auditHash: "sha256: 4a8d...f19c",
    approvedBy: "Brand Manager (HITL Manual)",
    approvedAt: "23 Des 2026, 14:22 WIB",
  },
};
