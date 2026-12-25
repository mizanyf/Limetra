"use client";

import { useId, type ReactNode } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export type ConfirmDialogTone = "danger" | "warning" | "primary";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  loadingLabel?: string;
  tone?: ConfirmDialogTone;
  loading?: boolean;
  error?: string;
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

const TONE_STYLES: Record<
  ConfirmDialogTone,
  { iconWrap: string; icon: string; confirm: string }
> = {
  danger: {
    iconWrap: "bg-rose-100",
    icon: "text-[#BE123C]",
    confirm: "bg-[#BE123C] hover:bg-[#9F1239]",
  },
  warning: {
    iconWrap: "bg-[#FEF3C7]",
    icon: "text-[#B45309]",
    confirm: "bg-[#B45309] hover:bg-[#92400E]",
  },
  primary: {
    iconWrap: "bg-[#F5F3FF]",
    icon: "text-[#5B21B6]",
    confirm: "bg-[#6D28D9] hover:bg-[#5B21B6]",
  },
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  loadingLabel = "Memproses...",
  tone = "danger",
  loading = false,
  error,
  children,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEscapeKey(open && !loading, onClose);

  if (!open) return null;

  const styles = TONE_STYLES[tone];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={loading || undefined}
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${styles.iconWrap}`}
          >
            <AlertTriangle
              className={`w-6 h-6 ${styles.icon}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <h2
                id={titleId}
                className="text-[17px] font-semibold text-[#111827]"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                aria-label="Tutup dialog konfirmasi"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div
              id={descriptionId}
              className="text-[13px] text-[#526075] mt-1.5 leading-relaxed"
            >
              {description}
            </div>
          </div>
        </div>

        {children ? <div className="space-y-2">{children}</div> : null}

        {error ? (
          <p
            role="alert"
            className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] font-medium text-[#BE123C]"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`min-h-[44px] px-4 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${styles.confirm}`}
          >
            {loading ? (
              <>
                <span
                  className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"
                  aria-hidden="true"
                />
                <span>{loadingLabel}</span>
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
