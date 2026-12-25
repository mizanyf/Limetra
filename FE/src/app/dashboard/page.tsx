"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CreateCampaignModal } from "@/components/brand/CreateCampaignModal";
import { apiFetch, handleUnauthorized } from "@/lib/api";

function DashboardEmptyState() {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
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
    setLogoutOpen(false);
    handleUnauthorized(router);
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
            onClick={() => {
              setLogoutError("");
              setLogoutOpen(true);
            }}
            className="inline-flex items-center justify-center min-h-[44px] px-2 text-[13px] text-[#64748B] hover:text-[#BE123C] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span>Keluar dari akun</span>
          </button>
        </div>
      </div>
      <CreateCampaignModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={(id) => router.push(`/dashboard/campaigns/${id}`)}
      />
      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun?"
        description="Sesi Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses dashboard."
        confirmLabel="Ya, Keluar"
        loadingLabel="Keluar..."
        tone="danger"
        loading={loggingOut}
        error={logoutError}
        onConfirm={handleLogout}
        onClose={() => {
          if (loggingOut) return;
          setLogoutOpen(false);
          setLogoutError("");
        }}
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
          handleUnauthorized(router);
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
