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
  const [title, setTitle] = useState("");
  const [totalBudget, setTotalBudget] = useState("25000000");
  const [secretCeiling, setSecretCeiling] = useState("2500000");
  const [targetCpe, setTargetCpe] = useState("500");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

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
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: trimmed,
            totalBudget: total,
            secretCeiling: ceiling,
            targetCpe: cpe,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Gagal membuat kampanye.");
        setSubmitting(false);
        return;
      }

      const data = await res.json();
      setTitle("");
      onClose();
      onSuccess(data.campaign.id);
    } catch (err) {
      setError("Terjadi kesalahan jaringan.");
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-[#090514]/55" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#EAECEF] shadow-2xl p-6 space-y-5">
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
              className="h-10 px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60"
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

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Tetap bersihkan sesi lokal jika request gagal
    } finally {
      clearStoredToken();
      setLoggingOut(false);
      router.push("/masuk");
    }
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
        
        <div className="mt-5">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#64748B] hover:text-[#BE123C] transition-colors disabled:opacity-60"
          >
            <span>{loggingOut ? "Keluar..." : "Keluar dari akun"}</span>
          </button>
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

  useEffect(() => {
    async function redirectToFirstCampaign() {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns`,
          { credentials: "include" }
        );
        if (!res.ok) {
          router.replace("/masuk");
          return;
        }
        const data = await res.json();
        const validCampaigns = Array.isArray(data.campaigns)
          ? data.campaigns.filter(
              (c: { id?: string }) => c.id && c.id !== "demo" && c.id !== "new"
            )
          : [];
        if (validCampaigns[0]?.id) {
          router.replace(
            `/dashboard/campaigns/${encodeURIComponent(validCampaigns[0].id)}`
          );
          return;
        } else {
          setNoCampaigns(true);
          setLoading(false);
        }
      } catch (err) {
        console.error('Dashboard redirect error:', err);
        router.replace("/masuk");
      }
    }
    redirectToFirstCampaign();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FB]">
        <p className="text-slate-600">Memuat kampanye...</p>
      </div>
    );
  }

  if (noCampaigns) {
    return <DashboardEmptyState />;
  }

  return null;
}
