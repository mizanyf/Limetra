"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus } from "lucide-react";
import { apiFetch, clearStoredToken } from "@/lib/api";

function CreateCampaignModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (campaignId: string) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [totalBudget, setTotalBudget] = useState("25000000");
  const [secretCeiling, setSecretCeiling] = useState("2500000");
  const [targetCpe, setTargetCpe] = useState("500");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [open, onClose, submitting]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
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

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/campaigns", {
        method: "POST",
        body: JSON.stringify({
          title: trimmed,
          totalBudget: total,
          secretCeiling: ceiling,
          targetCpe: cpe,
        }),
      });

      if (res.status === 401) {
        clearStoredToken();
        router.replace("/masuk");
        setSubmitting(false);
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.campaign?.id) {
        setError(
          typeof data?.error === "string" && data.error
            ? data.error
            : res.status >= 500
              ? "Tidak dapat terhubung ke server. Coba lagi."
              : "Gagal membuat kampanye."
        );
        setSubmitting(false);
        return;
      }

      setTitle("");
      onClose();
      onSuccess(data.campaign.id);
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-[#090514]/55"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] shadow-2xl p-6 space-y-5">
        <div>
          <h2 className="text-[17px] font-semibold text-[#111827]">
            Buat Kampanye Baru
          </h2>
          <p className="text-[12.5px] text-[#526075] mt-0.5">
            Atur nama dan batas anggaran rahasia untuk negosiasi AI.
          </p>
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
                step={10}
                value={targetCpe}
                onChange={(e) => setTargetCpe(e.target.value)}
                className="w-full h-10 rounded-[10px] border border-[#CBD5E1] px-3 text-[13.5px] text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
              />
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
              className="min-h-[44px] px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-60 disabled:cursor-not-allowed"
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

function DashboardEmptyState() {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const res = await apiFetch("/api/auth/logout", { method: "POST" });
      if (!res.ok && res.status !== 401) {
        const data = await res.json().catch(() => ({}));
        setLogoutError(
          typeof data?.error === "string" && data.error
            ? data.error
            : "Gagal keluar dari akun. Coba lagi."
        );
        return;
      }
    } catch {
      setLogoutError("Tidak dapat terhubung ke server. Coba lagi.");
      return;
    } finally {
      setLoggingOut(false);
    }
    clearStoredToken();
    router.push("/masuk");
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="mb-8 flex justify-center">
          <Image 
            src="/LogoLimetra.svg" 
            alt="Limetra" 
            width={80} 
            height={80} 
            unoptimized 
            priority 
            className="h-20 w-auto"
          />
        </div>
        <h1 className="text-[28px] font-bold text-[#111827] mb-3">Belum Ada Kampanye</h1>
        <p className="text-[15px] text-[#526075] mb-8 leading-relaxed">
          Buat kampanye pertama Anda untuk mulai bernegosiasi dengan kreator.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 h-12 px-6 rounded-[10px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[14px] font-semibold transition-colors"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>Buat Kampanye</span>
        </button>
        
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center min-h-[44px] px-2 text-[13px] text-[#64748B] hover:text-[#BE123C] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span>{loggingOut ? "Keluar..." : "Keluar dari akun"}</span>
          </button>
          {logoutError ? (
            <p role="alert" className="text-[12.5px] font-medium text-[#BE123C]">
              {logoutError}
            </p>
          ) : null}
        </div>
      </div>
      <CreateCampaignModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={(id) => router.push(`/dashboard/campaigns/${id}`)}
      />
    </div>
  );
}

export default function DashboardRedirectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [noCampaigns, setNoCampaigns] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function redirectToFirstCampaign() {
      setLoading(true);
      setError("");
      setNoCampaigns(false);
      try {
        const res = await apiFetch("/api/campaigns");
        if (!active) return;

        if (res.status === 401) {
          clearStoredToken();
          router.replace("/masuk");
          return;
        }

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setError(
            res.status >= 500
              ? "Tidak dapat terhubung ke server. Coba lagi."
              : typeof data?.error === "string" && data.error
                ? data.error
                : "Gagal memuat kampanye."
          );
          setLoading(false);
          return;
        }

        const data = await res.json().catch(() => null);
        if (!active) return;
        const validCampaigns = Array.isArray(data?.campaigns)
          ? data.campaigns.filter(
              (c: { id?: string }) => c.id && c.id !== "demo" && c.id !== "new"
            )
          : [];
        if (validCampaigns[0]?.id) {
          router.replace(
            `/dashboard/campaigns/${encodeURIComponent(validCampaigns[0].id)}`
          );
          return;
        }
        setNoCampaigns(true);
        setLoading(false);
      } catch {
        if (!active) return;
        setError("Tidak dapat terhubung ke server. Coba lagi.");
        setLoading(false);
      }
    }

    redirectToFirstCampaign();
    return () => {
      active = false;
    };
  }, [router, retryKey]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FB]">
        <p className="text-slate-600">Memuat kampanye...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FB] px-6">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-[#FECDD3] bg-white p-8 text-center space-y-4 shadow-sm"
        >
          <h1 className="text-[18px] font-semibold text-[#111827]">
            Tidak dapat terhubung ke server
          </h1>
          <p className="text-[13px] text-[#526075] leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => setRetryKey((key) => key + 1)}
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (noCampaigns) {
    return <DashboardEmptyState />;
  }

  return null;
}
