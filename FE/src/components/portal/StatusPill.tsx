import type { GuardrailBadgeStatus } from "@/lib/mock/types";

interface StatusPillProps {
  status: GuardrailBadgeStatus;
  className?: string;
}

const STATUS_STYLES: Record<GuardrailBadgeStatus, string> = {
  INVITED: "bg-[#EFF6FF] text-[#1D4ED8]",
  NEGOTIATING: "bg-[#F5F3FF] text-[#6D28D9]",
  PENDING_APPROVAL: "bg-[#FEF9EC] text-[#B45309]",
  AGREED: "bg-[#ECFDF5] text-[#047857]",
  ESCALATED: "bg-[#FFF1F2] text-[#BE123C]",
  REJECTED: "bg-[#F1F5F9] text-[#475569]",
  VALID: "bg-[#ECFDF5] text-[#047857]",
  LOLOS: "bg-[#ECFDF5] text-[#047857]",
  DIBLOKIR: "bg-[#FFF1F2] text-[#BE123C]",
  DIJEDA: "bg-[#FEF9EC] text-[#B45309]",
  PULIH: "bg-[#ECFDF5] text-[#047857]",
  TERKALIBRASI: "bg-[#ECFDF5] text-[#047857]",
  "ANOMALI ER": "bg-[#FFF1F2] text-[#BE123C]",
};

const STATUS_LABELS: Record<GuardrailBadgeStatus, string> = {
  INVITED: "Diundang",
  NEGOTIATING: "Negosiasi",
  PENDING_APPROVAL: "Menunggu",
  AGREED: "Disetujui",
  ESCALATED: "Eskalasi",
  REJECTED: "Ditolak",
  VALID: "Valid",
  LOLOS: "Lolos",
  DIBLOKIR: "Diblokir",
  DIJEDA: "Dijeda",
  PULIH: "Pulih",
  TERKALIBRASI: "Terkalibrasi",
  "ANOMALI ER": "Anomali ER",
};

export function StatusPill({ status, className = "" }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${STATUS_STYLES[status]} ${className}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
