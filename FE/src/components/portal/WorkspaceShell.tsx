"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch, clearStoredToken } from "@/lib/api";
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: ReactNode;
  badgeText?: string;
  badgeTone?: "violet" | "emerald" | "rose";
  exact?: boolean;
}

export interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

interface WorkspaceShellProps {
  logoHref?: string;
  logoLabel?: string;
  switcherLabel: string;
  switcherDot?: "emerald" | "rose";
  switcherSlot?: ReactNode;
  navGroups: SidebarNavGroup[];
  profileInitials: string;
  profileName: string;
  profileRole: string;
  roleLabel: string; // Required for aria-labels
  topbarStatusText: string;
  showAlertBadge?: boolean;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  helpTitle: string;
  helpDescription: string;
  children: ReactNode;
}

export function WorkspaceShell({
  logoHref = "/",
  logoLabel = "Kembali ke Beranda Limetra",
  switcherLabel,
  switcherDot,
  switcherSlot,
  navGroups,
  profileInitials,
  profileName,
  profileRole,
  roleLabel,
  topbarStatusText,
  showAlertBadge = false,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  helpTitle,
  helpDescription,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setHelpOpen(false);
        setNotifOpen(false);
        if (!loggingOut) {
          setLogoutOpen(false);
          setLogoutError("");
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loggingOut]);

  async function handleConfirmLogout() {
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
    setLogoutOpen(false);
    router.push("/masuk");
  }

  function isActiveItem(item: SidebarNavItem) {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  function renderSidebarContent(isMobile: boolean) {
    const isIconOnly = !isMobile && collapsed;

    return (
      <div className={`flex flex-col justify-between h-full py-5 ${isIconOnly ? "px-2.5" : "px-3.5"}`}>
        <div className="space-y-5">
          <div
            className={`flex items-center min-h-[36px] ${
              isIconOnly ? "flex-col justify-center gap-3 px-0" : "justify-between px-1"
            }`}
          >
            <Link
              href={logoHref}
              title={isIconOnly ? logoLabel : undefined}
              className={
                isIconOnly
                  ? "flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD] rounded-md"
                  : "inline-flex h-10 items-center overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
              }
              aria-label={logoLabel}
            >
              {isIconOnly ? (
                <Image
                  src="/LogoLimetra.svg"
                  alt=""
                  width={23}
                  height={28}
                  unoptimized
                  priority
                  className="h-7 w-auto object-contain shrink-0"
                />
              ) : (
                <Image
                  src="/LogoLimetra.png"
                  alt="Limetra"
                  width={180}
                  height={64}
                  unoptimized
                  priority
                  className="h-[64px] w-auto max-w-none shrink-0 object-contain"
                />
              )}
            </Link>

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#C4B5FD]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-expanded={!collapsed}
                aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
                title={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:outline-2 focus-visible:outline-[#C4B5FD] shrink-0"
              >
                {collapsed ? (
                  <PanelLeftOpen size={17} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={17} strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {!isIconOnly ? (
            switcherSlot ?? (
              <div className="flex items-center justify-between h-10 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] transition-colors text-[13px] font-medium text-[#F3F4F6]">
                <span className="flex items-center gap-2 truncate">
                  {switcherDot ? (
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        switcherDot === "rose" ? "bg-[#F43F5E]" : "bg-[#10B981]"
                      }`}
                    />
                  ) : null}
                  <span className="truncate">{switcherLabel}</span>
                </span>
                <span className="text-[11px] font-medium text-[#94A3B8] shrink-0">
                  Aktif
                </span>
              </div>
            )
          ) : null}

          <nav aria-label={`Navigasi ${roleLabel}`} className={isIconOnly ? "space-y-3" : "space-y-6"}>
            {navGroups.map((group, groupIdx) => (
              <div key={group.label} className="space-y-1.5">
                {!isIconOnly ? (
                  <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500 whitespace-nowrap">
                    {group.label}
                  </p>
                ) : groupIdx > 0 ? (
                  <div className="h-px bg-white/[0.08] mx-2 mb-2" aria-hidden="true" />
                ) : null}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isActiveItem(item);
                    const badgeClasses =
                      item.badgeTone === "emerald"
                        ? "bg-[#10B981]/15 text-[#6EE7B7]"
                        : item.badgeTone === "rose"
                          ? "bg-[#F43F5E]/20 text-[#FDA4AF]"
                          : "bg-[#6D28D9]/30 text-[#DDD6FE]";

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          title={isIconOnly ? item.label : undefined}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center ${
                            isIconOnly ? "justify-center px-0" : "justify-between px-3"
                          } min-h-[44px] rounded-xl text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD] ${
                            active
                              ? "bg-white/[0.08] text-white font-medium"
                              : "text-[#94A3B8] font-normal hover:bg-white/[0.04] hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`shrink-0 ${
                                active ? "text-[#C4B5FD]" : "text-[#64748B]"
                              }`}
                            >
                              {item.icon}
                            </span>
                            {!isIconOnly ? (
                              <span className="truncate">{item.label}</span>
                            ) : null}
                          </span>
                          {!isIconOnly && item.badgeText ? (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${badgeClasses}`}
                            >
                              {item.badgeText}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-3.5 border-t border-white/[0.08]">
          <div
            className={`flex items-center ${
              isIconOnly ? "flex-col justify-center gap-2.5" : "justify-between gap-2.5"
            }`}
          >
            <div
              className="flex items-center gap-2.5 min-w-0"
              title={isIconOnly ? `${profileName} — ${profileRole}` : undefined}
            >
              <div className="w-8 h-8 rounded-full bg-[#261E40] text-[#DDD6FE] text-[12px] font-semibold flex items-center justify-center shrink-0">
                {profileInitials}
              </div>
              {!isIconOnly ? (
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#F3F4F6] truncate">
                    {profileName}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {profileRole}
                  </p>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                setLogoutError("");
                setLogoutOpen(true);
              }}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:outline-2 focus-visible:outline-[#C4B5FD] shrink-0"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F8FB] text-[#111827]">
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#0E0B18] border-r border-white/[0.08] transition-[width] duration-200 sticky top-0 h-screen ${
          collapsed ? "w-[72px] overflow-hidden" : "w-[248px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label={`Menu ${roleLabel}`}
        >
          <div
            className="fixed inset-0 bg-[#090514]/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] bg-[#0E0B18] border-r border-white/[0.08] h-full">
            {renderSidebarContent(true)}
          </aside>
        </div>
      ) : null}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#EAECEF] px-4 sm:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-[360px]">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#6D28D9]"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <label className="relative flex-1 block">
              <span className="sr-only">{searchPlaceholder}</span>
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-[38px] pl-9 pr-3 rounded-[10px] bg-[#F3F4F6] text-[13px] text-[#111827] placeholder:text-[#526075] border border-transparent focus:border-[#6D28D9]/45 focus:bg-white focus:outline-none transition-colors"
              />
            </label>
          </div>

          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 relative">
            {/* Alert-Only Badge: hanya muncul saat showAlertBadge === true */}
            {showAlertBadge ? (
              <div className="hidden sm:flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-amber-50 border border-amber-200">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span className="text-[12px] font-medium text-amber-800">
                  {topbarStatusText}
                </span>
              </div>
            ) : null}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
                aria-label="Status dan Notifikasi Portal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#6D28D9]"
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              {notifOpen ? (
                <div
                  role="dialog"
                  aria-label="Ringkasan status portal"
                  className="absolute right-0 top-[calc(100%+8px)] z-40 w-72 rounded-xl bg-white border border-[#EAECEF] shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F3F7]">
                    <p className="text-[12px] font-semibold text-[#111827]">
                      Status Operasional
                    </p>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Tutup ringkasan status"
                      className="min-h-[44px] min-w-[44px] -m-2 inline-flex items-center justify-center rounded-md text-[#526075] hover:text-[#111827]"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="space-y-2 text-[12px] text-[#4B5563]">
                    <p className="font-medium text-[#111827]">{topbarStatusText}</p>
                    <p>
                      Seluruh batas anggaran dan validasi CPE berjalan terpisah dari lapisan AI.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setHelpOpen(true);
              }}
              aria-label="Panduan Guardrail"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#6D28D9]"
            >
              <HelpCircle className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:px-7 lg:py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {helpOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-help-title"
          onClick={() => setHelpOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[14px] bg-white border border-[#EAECEF] p-6 shadow-[0_8px_30px_rgba(15,23,42,0.12)] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="portal-help-title"
                className="text-[16px] font-semibold text-[#111827]"
              >
                {helpTitle}
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Tutup dialog bantuan"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              {helpDescription}
            </p>
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3 text-[12px] text-[#4B5563] space-y-1">
              <p className="font-semibold text-[#111827]">Navigasi Cepat</p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/dashboard"
                  onClick={() => setHelpOpen(false)}
                  className="inline-flex items-center min-h-[44px] text-[#6D28D9] font-medium hover:underline"
                >
                  Portal Brand
                </Link>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {logoutOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-logout-title"
          onClick={() => {
            if (!loggingOut) {
              setLogoutOpen(false);
              setLogoutError("");
            }
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="portal-logout-title"
                  className="text-[16px] font-semibold text-[#111827]"
                >
                  Keluar dari Akun?
                </h2>
                <p className="text-[13px] text-[#526075] mt-1 leading-relaxed">
                  Sesi Anda akan diakhiri dan Anda perlu masuk kembali untuk
                  mengakses dashboard.
                </p>
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => {
                  setLogoutOpen(false);
                  setLogoutError("");
                }}
                aria-label="Tutup dialog keluar"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {logoutError ? (
              <p
                role="alert"
                className="rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] font-medium text-[#BE123C]"
              >
                {logoutError}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setLogoutOpen(false);
                  setLogoutError("");
                }}
                disabled={loggingOut}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#E2E8F0] text-[13px] font-medium text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                disabled={loggingOut}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#BE123C] text-[13px] font-semibold text-white hover:bg-[#9F1239] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loggingOut ? "Keluar..." : "Ya, Keluar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
