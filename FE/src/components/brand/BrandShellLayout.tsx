"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  Activity,
  AlertCircle,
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
} from "lucide-react";
import {
  WorkspaceShell,
  type SidebarNavGroup,
} from "@/components/portal/WorkspaceShell";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { BrandPortalProvider, useBrandPortal } from "./BrandPortalContext";
import { CreateCampaignModal } from "./CreateCampaignModal";
import { NotificationBell } from "./NotificationBell";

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

  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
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

function BrandShellInner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const {
    campaignId,
    campaigns,
    campaignsLoaded,
    createCampaign,
    searchQuery,
    setSearchQuery,
    pendingHitlCount,
    manualTakeoverActive,
    error,
    retry,
    campaignNotFound,
  } = useBrandPortal();
  const [createOpen, setCreateOpen] = useState(false);
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchMe() {
      try {
        const res = await apiFetch("/api/auth/me");
        if (!active) return;
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          setEmailVerified(!!data?.user?.emailVerified);
        } else if (res.status === 401) {
          setEmailVerified(null);
        }
      } catch {
        setEmailVerified(null);
      }
    }
    fetchMe();
  }, []);

  const showVerificationBanner = emailVerified === false;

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

  const [dismissed, setDismissed] = useState(false);

  const verificationBanner =
    showVerificationBanner && !dismissed ? (
      <div className="sticky top-0 z-40 border-b border-slate-700/30 px-6 sm:px-7 bg-[#090514]/40 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <p className="text-[12px] text-slate-300 leading-none">
              Email Anda belum terverifikasi.{" "}
              <button
                type="button"
                onClick={() => {
                  void apiFetch("/api/auth/resend-verification", {
                    method: "POST",
                  }).catch(() => {});
                }}
                className="ml-1 text-xs text-[#6D28D9] underline underline-offset-2 hover:text-[#A78BFA] transition-colors"
              >
                Kirim ulang
              </button>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Tutup peringatan"
            className="min-h-[26px] min-w-[26px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-colors"
          >
            ×
          </button>
        </div>
      </div>
    ) : null;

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
      {verificationBanner}
      <WorkspaceShell
        logoHref="/dashboard"
        logoLabel="Kembali ke Dashboard"
        switcherLabel="Kampanye"
        switcherSlot={
          <BrandCampaignSwitcher onOpenCreate={() => setCreateOpen(true)} />
        }
        notificationSlot={<NotificationBell />}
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
        createCampaign={createCampaign}
        onSuccess={(id) =>
          router.push(`/dashboard/campaigns/${encodeURIComponent(id)}`)
        }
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
