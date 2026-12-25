"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronDown,
  FileText,
  LayoutGrid,
  Plus,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  X,
} from "lucide-react";
import {
  WorkspaceShell,
  type SidebarNavGroup,
} from "@/components/portal/WorkspaceShell";
import { BrandPortalProvider, useBrandPortal } from "./BrandPortalContext";

function BrandCampaignSwitcher({
  onOpenCreate,
}: {
  onOpenCreate: () => void;
}) {
  const router = useRouter();
  const { campaignId, campaigns } = useBrandPortal();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeCampaign = campaigns.find((c) => c.id === campaignId);
  const displayText = campaigns.length === 0 ? "Belum ada kampanye" : (activeCampaign?.title ?? campaigns[0]?.title ?? "Belum ada kampanye");

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full h-10 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.08] flex items-center justify-between gap-2 text-[13px] font-medium text-[#F3F4F6] transition-colors focus-visible:outline-2 focus-visible:outline-[#C4B5FD]"
      >
        <span className={`truncate ${campaigns.length === 0 ? 'text-[#94A3B8] italic' : ''}`}>{displayText}</span>
        <ChevronDown
          size={15}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`shrink-0 text-[#94A3B8] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Pilih kampanye"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl bg-[#181329] border border-white/[0.10] shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-1.5 space-y-0.5"
        >
          {campaigns.length > 0 ? (
            <div className="max-h-52 overflow-y-auto space-y-0.5">
              {campaigns.map((camp) => {
                const isSelected = camp.id === campaignId;
                return (
                  <button
                    key={camp.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setOpen(false);
                      if (camp.id !== campaignId) {
                        router.push(`/dashboard/campaigns/${encodeURIComponent(camp.id)}`);
                      }
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? "bg-white/[0.10] text-white font-medium"
                        : "text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span className="truncate">{camp.title}</span>
                    {isSelected ? (
                      <Check size={14} strokeWidth={2} className="shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className={campaigns.length > 0 ? "pt-1 mt-1 border-t border-white/[0.08]" : ""}>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCreate();
              }}
              className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[13px] font-medium text-[#DDD6FE] hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              <span>Buat kampanye baru</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CreateCampaignModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { createCampaign } = useBrandPortal();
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

    setSubmitting(true);
    const result = await createCampaign({
      title: trimmed,
      totalBudget: total,
      secretCeiling: ceiling,
      targetCpe: cpe,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setTitle("");
    onClose();
    router.push(`/dashboard/campaigns/${encodeURIComponent(result.campaign.id)}`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-campaign-title"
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
              id="create-campaign-title"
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

function BrandShellInner({ children }: { children: ReactNode }) {
  const {
    campaignId,
    campaigns,
    campaignsLoaded,
    searchQuery,
    setSearchQuery,
    pendingHitlCount,
    manualTakeoverActive,
    error,
    retry,
    campaignNotFound,
  } = useBrandPortal();
  const [createOpen, setCreateOpen] = useState(false);

  const base = `/dashboard/campaigns/${campaignId}`;
  const hasCampaigns = campaigns.length > 0;
  const isInvalidCampaign =
    campaignId === "demo" ||
    campaignId === "new" ||
    (campaignsLoaded &&
      (campaigns.length === 0 || !campaigns.some((c) => c.id === campaignId)));

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div
          role="alert"
          className="max-w-md w-full text-center space-y-4"
        >
          <div className="mx-auto w-12 h-12 rounded-full bg-[#FEF2F2] flex items-center justify-center">
            <AlertTriangle
              className="w-5 h-5 text-[#BE123C]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <h1 className="text-[20px] font-semibold text-[#111827]">
            Tidak dapat terhubung ke server
          </h1>
          <p className="text-[13px] text-[#526075]">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (!campaignsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-[13px] text-[#526075]">Memuat kampanye...</p>
      </div>
    );
  }

  if (campaignNotFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center">
            <AlertTriangle
              className="w-5 h-5 text-[#B45309]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <h1 className="text-[20px] font-semibold text-[#111827]">
            Kampanye tidak ditemukan
          </h1>
          <p className="text-[13px] text-[#526075]">
            Kampanye dengan ID tersebut tidak tersedia atau bukan milik akun
            Anda.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ponytail: placeholder id atau belum ada kampanye, biarkan child menangani redirect / empty state
  if (!hasCampaigns || isInvalidCampaign) {
    return <>{children}</>;
  }

  const navGroups: SidebarNavGroup[] = [
    {
      label: "WORKSPACE",
      items: [
        {
          label: "Kampanye",
          href: base,
          exact: true,
          icon: <LayoutGrid size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Antrean Persetujuan",
          href: `${base}/hitl`,
          badgeText: hasCampaigns && pendingHitlCount > 0 ? String(pendingHitlCount).padStart(2, "0") : undefined,
          badgeTone: "violet",
          icon: <ShieldCheck size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Aturan Negosiasi AI",
          href: `${base}/agent-brain`,
          icon: <SlidersHorizontal size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "DOKUMEN & AUDIT",
      items: [
        {
          label: "Kontrak PDF",
          href: `${base}/contracts`,
          icon: <FileText size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Audit Log",
          href: `${base}/audit`,
          icon: <Activity size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "KONTROL",
      items: [
        {
          label: "Ambil Alih Chat",
          href: `${base}/takeover`,
          icon: <UserCheck size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Pengaturan",
          href: `${base}/settings`,
          icon: <Settings size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
  ];

  return (
    <>
      <WorkspaceShell
        logoHref="/dashboard"
        logoLabel="Kembali ke Dashboard"
        switcherLabel="Kampanye"
        switcherSlot={
          <BrandCampaignSwitcher onOpenCreate={() => setCreateOpen(true)} />
        }
        navGroups={navGroups}
        profileInitials="BM"
        profileName="Brand Manager"
        profileRole="Pemilik Kampanye"
        roleLabel="Portal Brand"
        topbarStatusText={
          manualTakeoverActive ? "Chat Diambil Alih" : "Sistem Berjalan Normal"
        }
        showAlertBadge={manualTakeoverActive}
        searchPlaceholder="Cari @kreator atau status..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        helpTitle="Panduan Portal Brand"
        helpDescription="Batas anggaran rahasia disimpan aman di server dan tidak pernah dibagikan ke AI maupun kreator. Setiap kesepakatan baru bisa resmi disetujui setelah Anda meninjau dan mengeklik Setujui."
      >
        {children}
      </WorkspaceShell>

      <CreateCampaignModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </>
  );
}

export function BrandShellLayout({
  campaignId,
  children,
}: {
  campaignId: string;
  children: ReactNode;
}) {
  return (
    <BrandPortalProvider campaignId={campaignId}>
      <BrandShellInner>{children}</BrandShellInner>
    </BrandPortalProvider>
  );
}
