import type { ContractStatus } from "@/types/limetra";

export type GuardrailBadgeStatus =
  | ContractStatus
  | "VALID"
  | "LOLOS"
  | "DIBLOKIR"
  | "DIJEDA"
  | "PULIH"
  | "TERKALIBRASI"
  | "ANOMALI ER";

export interface ContractPreviewData {
  id: string;
  fileName: string;
  campaignName: string;
  creatorHandle: string;
  sessionLabel: string;
  status: ContractStatus;
  finalFeeIdr: number;
  projectedCpeIdr: number;
  publicAvgEngagement: number;
  usageRightsDays?: number;
  deliverables: string[];
  tradeOffSummary: string[];
  approvedAt?: string;
  contractPdfUrl: string;
  contractSource?: "AUTO" | "UPLOADED";
  customContractFilename?: string | null;
}

export { formatIdr, formatNumberId } from "@/lib/format";
export type { BrandNegotiationSession } from "@/types/limetra";
export type { ContractStatus } from '@/types/limetra';
