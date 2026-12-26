export const AUDIT_LOG_TYPES = [
  "GUARDRAIL_CHECK",
  "PROMPT_INJECTION",
  "INVITATION_ACCEPTED",
  "CREATOR_ACCEPTED_PROPOSAL",
  "HITL_APPROVED",
  "HITL_REJECTED",
  "MANUAL_MESSAGE",
  "MANUAL_ESCALATION",
  "KILL_SWITCH",
  "SANDBOX_RESET",
] as const;

export type AuditLogType = (typeof AUDIT_LOG_TYPES)[number];

export const AUDIT_TYPE_LABELS: Record<AuditLogType, string> = {
  GUARDRAIL_CHECK: "Guardrail",
  PROMPT_INJECTION: "Prompt Injection",
  INVITATION_ACCEPTED: "Undangan Diterima",
  CREATOR_ACCEPTED_PROPOSAL: "Kreator Setuju",
  HITL_APPROVED: "HITL Approve",
  HITL_REJECTED: "HITL Reject",
  MANUAL_MESSAGE: "Pesan Manual",
  MANUAL_ESCALATION: "Eskalasi Manual",
  KILL_SWITCH: "Kill-Switch",
  SANDBOX_RESET: "Reset Sandbox",
};

export function getAuditTypeLabel(type: string): string {
  return AUDIT_TYPE_LABELS[type as AuditLogType] ?? type;
}

export const SEVERITY_BADGE_STYLES: Record<string, string> = {
  INFO: "bg-[#EFF6FF] text-[#1D4ED8]",
  MEDIUM: "bg-[#FEF9EC] text-[#B45309]",
  HIGH: "bg-[#FFF1F2] text-[#BE123C]",
  WARNING: "bg-[#FEF9EC] text-[#B45309]",
  ERROR: "bg-[#FFF1F2] text-[#BE123C]",
};

export function getSeverityBadgeClass(severity: string): string {
  return (
    SEVERITY_BADGE_STYLES[severity.toUpperCase()] ??
    "bg-[#F1F5F9] text-[#475569]"
  );
}

export const SEVERITY_LABELS: Record<string, string> = {
  INFO: "Info",
  MEDIUM: "Sedang",
  HIGH: "Tinggi",
  WARNING: "Peringatan",
  ERROR: "Galat",
};

export function getSeverityLabel(severity: string): string {
  return SEVERITY_LABELS[severity.toUpperCase()] ?? severity;
}
