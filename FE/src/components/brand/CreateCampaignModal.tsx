"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export interface CreateCampaignInput {
  title: string;
  totalBudget: number;
  secretCeiling: number;
  targetCpe: number;
}

type CreateCampaignResult =
  | { ok: true; campaign: { id: string } }
  | { ok: false; error: string };

interface CreateCampaignModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (campaignId: string) => void;
  createCampaign?: (
    input: CreateCampaignInput
  ) => Promise<CreateCampaignResult>;
}

export function CreateCampaignModal({
  open,
  onClose,
  onSuccess,
  createCampaign,
}: CreateCampaignModalProps) {
  const router = useRouter();
  const titleId = useId();
  const [title, setTitle] = useState("");
  const [totalBudget, setTotalBudget] = useState("25000000");
  const [secretCeiling, setSecretCeiling] = useState("2500000");
  const [targetCpe, setTargetCpe] = useState("500");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEscapeKey(open && !submitting, onClose);

  if (!open) return null;

  async function createViaApi(
    input: CreateCampaignInput
  ): Promise<CreateCampaignResult> {
    try {
      const res = await apiFetch("/api/campaigns", {
        method: "POST",
        body: JSON.stringify(input),
      });

      if (res.status === 401) {
        handleUnauthorized(router);
        return { ok: false, error: "" };
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.campaign?.id) {
        return {
          ok: false,
          error:
            typeof data?.error === "string" && data.error
              ? data.error
              : res.status >= 500
                ? "Tidak dapat terhubung ke server. Coba lagi."
                : "Gagal membuat kampanye.",
        };
      }

      return { ok: true, campaign: { id: String(data.campaign.id) } };
    } catch {
      return {
        ok: false,
        error: "Tidak dapat terhubung ke server. Coba lagi.",
      };
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmed = title.trim();
    if (trimmed.length < 3) {
      setError("Nama kampanye minimal 3 karakter.");
      return;
    }

    const total = Number(totalBudget);
    const ceiling = Number(secretCeiling);
    const cpe = Number(targetCpe);
    if (!total || total <= 0 || !ceiling || ceiling <= 0 || !cpe || cpe <= 0) {
      setError("Semua angka anggaran dan target CPE harus lebih dari 0.");
      return;
    }
    if (ceiling > total) {
      setError("Batas rahasia per kreator tidak boleh melebihi total anggaran.");
      return;
    }

    setSubmitting(true);
    const result = await (createCampaign ?? createViaApi)({
      title: trimmed,
      totalBudget: total,
      secretCeiling: ceiling,
      targetCpe: cpe,
    });
    setSubmitting(false);

    if (!result.ok) {
      if (result.error) setError(result.error);
      return;
    }

    setTitle("");
    onClose();
    onSuccess(result.campaign.id);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-[#090514]/55"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id={titleId}
              className="text-[17px] font-semibold text-[#111827]"
            >
              Buat Kampanye Baru
            </h2>
            <p className="text-[12.5px] text-[#526075] mt-0.5">
              Atur nama dan batas anggaran rahasia untuk negosiasi AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal buat kampanye"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[12.5px] font-medium text-[#374151]">
              Nama Kampanye
            </span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Ramadan 2026"
              className="w-full h-10 rounded-[10px] border border-[#CBD5E1] px-3 text-[13.5px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-medium text-[#374151]">
                Total Anggaran (Rp)
              </span>
              <input
                type="number"
                required
                min={100000}
                max={100000000000}
                step={100000}
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                className="w-full h-10 rounded-[10px] border border-[#CBD5E1] px-3 text-[13.5px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-medium text-[#374151]">
                Target CPE (Rp)
              </span>
              <input
                type="number"
                required
                min={10}
                max={100000000000}
                step={10}
                value={targetCpe}
                onChange={(e) => setTargetCpe(e.target.value)}
                className="w-full h-10 rounded-[10px] border border-[#CBD5E1] px-3 text-[13.5px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
              />
              <span className="block text-[11px] text-[#64748B]">
                Target biaya per 1 interaksi (like, komentar, share) konten kreator.
              </span>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[12.5px] font-medium text-[#374151]">
              Batas Rahasia per Kreator (Rp)
            </span>
            <input
              type="number"
              required
              min={100000}
              max={100000000000}
              step={50000}
              value={secretCeiling}
              onChange={(e) => setSecretCeiling(e.target.value)}
              className="w-full h-10 rounded-[10px] border border-[#CBD5E1] px-3 text-[13.5px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
            />
          </label>

          {error ? (
            <p className="text-[12.5px] font-medium text-[#BE123C]">{error}</p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-4 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? "Menyimpan..." : "Simpan Kampanye"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateCampaignModal;
