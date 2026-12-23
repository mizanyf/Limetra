export type ContractStatus =
  | "NEGOTIATING"
  | "PENDING_APPROVAL"
  | "AGREED"
  | "ESCALATED";

export type GuardrailBadgeStatus =
  | ContractStatus
  | "VALID"
  | "LOLOS"
  | "DIBLOKIR"
  | "DIJEDA"
  | "PULIH"
  | "TERKALIBRASI"
  | "ANOMALI ER";

export interface ContractDeliverableItem {
  id: string;
  label: string;
  detail: string;
  quantity: string;
}

export interface ContractDocumentData {
  id: string;
  fileName: string;
  contractCode: string;
  campaignName: string;
  creatorHandle: string;
  sessionLabel: string;
  status: ContractStatus;
  updatedAt: string;
  finalFeeIdr: number;
  projectedCpeIdr: number;
  estimatedViews: number;
  engagementRate: number;
  deliverables: ContractDeliverableItem[];
  tradeOffSummary: string[];
  auditCertificateStatus: "Terverifikasi" | "Menunggu Persetujuan" | "Terkunci";
  auditHash: string;
  approvedBy?: string;
  approvedAt?: string;
}

export function formatIdr(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function formatNumberId(value: number): string {
  return value.toLocaleString("id-ID");
}
