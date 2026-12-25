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

export const AUDIT_SEVERITIES = ["INFO", "MEDIUM", "HIGH"] as const;

export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];
