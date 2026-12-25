"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  FlaskConical,
  Power,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  WorkspaceShell,
  type SidebarNavGroup,
} from "@/components/portal/WorkspaceShell";
import { apiFetch, clearStoredToken } from "@/lib/api";
import { AdminPortalProvider, useAdminPortal } from "./AdminPortalContext";

function AdminShellInner({ children }: { children: ReactNode }) {
  const { searchQuery, setSearchQuery, globalKillSwitchOn, error, refresh } =
    useAdminPortal();

  const navGroups: SidebarNavGroup[] = [
    {
      label: "OPERASI AI",
      items: [
        {
          label: "AI Ops",
          href: "/admin",
          exact: true,
          icon: <Activity size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Kill-Switch",
          href: "/admin/kill-switch",
          badgeText: globalKillSwitchOn ? "ON" : "OFF",
          badgeTone: globalKillSwitchOn ? "rose" : "emerald",
          icon: <Power size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Sandbox",
          href: "/admin/sandbox",
          icon: <FlaskConical size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "DATA & KEPATUHAN",
      items: [
        {
          label: "Audit Logs",
          href: "/admin/audit-logs",
          icon: <ClipboardList size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          label: "Master KOL",
          href: "/admin/master-kol",
          icon: <Users size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
    {
      label: "SISTEM",
      items: [
        {
          label: "Konfigurasi Engine",
          href: "/admin/settings",
          icon: <Settings size={17} strokeWidth={1.5} aria-hidden="true" />,
        },
      ],
    },
  ];

  return (
    <WorkspaceShell
      logoHref="/admin"
      logoLabel="Kembali ke Konsol Admin"
      switcherLabel={
        globalKillSwitchOn ? "AI Ops (Dijeda Global)" : "AI Ops Production"
      }
      switcherDot={globalKillSwitchOn ? "rose" : "emerald"}
      navGroups={navGroups}
      profileInitials="SA"
      profileName="Super Admin"
      profileRole="System Operator"
      roleLabel="Super Admin"
      topbarStatusText={
        globalKillSwitchOn ? "Kill-Switch Global Aktif" : "Engine Normal"
      }
      showAlertBadge={globalKillSwitchOn}
      searchPlaceholder="Cari event, KOL, atau sesi..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      helpTitle="Konsol Operasi Super Admin"
      helpDescription="Super Admin mengawasi latensi guardrail, mengaktifkan Kill-Switch darurat lintas kampanye, mengaudit log lintas tenant, mengkalibrasi Master KOL publik, dan menguji skenario di Sandbox."
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-[12.5px] text-[#9F1239]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="min-h-[34px] rounded-[8px] border border-[#FDA4AF] bg-white px-3 text-[12px] font-semibold text-[#9F1239] hover:bg-[#FFE4E6] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}
      {children}
    </WorkspaceShell>
  );
}

type AdminAccessState = "checking" | "ready" | "forbidden" | "error";

export function AdminShellLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [accessState, setAccessState] = useState<AdminAccessState>("checking");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function verifyAdminAccess() {
      setAccessState("checking");
      setErrorMessage("");
      try {
        const res = await apiFetch("/api/auth/me");
        if (!active) return;

        if (res.status === 401) {
          clearStoredToken();
          router.replace("/masuk?next=/admin");
          return;
        }

        if (!res.ok) {
          setErrorMessage("Tidak dapat memverifikasi akses admin. Coba lagi.");
          setAccessState("error");
          return;
        }

        const data = await res.json().catch(() => null);
        if (!active) return;

        if (data?.user?.role === "admin") {
          setAccessState("ready");
        } else {
          setAccessState("forbidden");
        }
      } catch {
        if (!active) return;
        setErrorMessage("Tidak dapat terhubung ke server.");
        setAccessState("error");
      }
    }
    verifyAdminAccess();
    return () => {
      active = false;
    };
  }, [router, retryKey]);

  if (accessState === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-[13px] text-[#526075]">Memeriksa akses admin...</p>
      </div>
    );
  }

  if (accessState === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div className="max-w-md w-full text-center space-y-4">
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
          <p className="text-[13px] text-[#526075]">{errorMessage}</p>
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

  if (accessState === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#FEF9EC] flex items-center justify-center">
            <ShieldAlert
              className="w-5 h-5 text-[#B45309]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#B45309]">
            403 — Akses Ditolak
          </p>
          <h1 className="text-[20px] font-semibold text-[#111827]">
            Halaman ini hanya untuk Super Admin
          </h1>
          <p className="text-[13px] text-[#526075] leading-relaxed">
            Akun Anda terdaftar sebagai Brand Manager. Kembali ke Portal Brand
            untuk mengelola kampanye Anda.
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

  return (
    <AdminPortalProvider>
      <AdminShellInner>{children}</AdminShellInner>
    </AdminPortalProvider>
  );
}
