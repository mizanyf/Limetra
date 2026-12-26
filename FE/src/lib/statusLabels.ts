import type { ContractStatus } from "@/types/limetra";

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  INVITED: "Diundang",
  NEGOTIATING: "Negosiasi",
  PENDING_APPROVAL: "Menunggu Persetujuan",
  AGREED: "Disetujui",
  ESCALATED: "Eskalasi",
  REJECTED: "Ditolak",
};

export function getContractStatusLabel(status: string): string {
  return CONTRACT_STATUS_LABELS[status as ContractStatus] ?? status;
}

const TRACE_STATUS_LABELS: Record<string, string> = {
  LOLOS: "Lolos",
  AKTIF: "Aktif",
  DIBLOKIR: "Diblokir",
  COUNTER: "Penawaran Balik",
  TERISOLASI: "Terisolasi",
  VALID: "Valid",
};

export function getTraceStatusLabel(status: string): string {
  return TRACE_STATUS_LABELS[status.toUpperCase()] ?? status;
}
