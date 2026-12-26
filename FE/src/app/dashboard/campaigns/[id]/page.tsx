"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChartColumn,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Plus,
  X,
} from "lucide-react";
import type { BrandNegotiationSession } from "@/lib/mock/brand.mock";
import { formatIdr } from "@/lib/format";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { BrandCpeChart } from "@/components/brand/BrandCpeChart";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";
import { useEscapeKey } from "@/hooks/useEscapeKey";

const DELIVERABLE_PRESETS = [
  "1x TikTok Video (45 hingga 60 detik) + 2x Instagram Story",
  "1x Instagram Reels + 2x Instagram Story + 1x Revisi Minor",
  "2x TikTok Video + Paid Ads Whitelisting 30 Hari",
];

const PERIOD_OPTIONS = [
  { days: 7, label: "7 Hari Terakhir" },
  { days: 30, label: "30 Hari Terakhir" },
  { days: 90, label: "90 Hari Terakhir" },
];

const CREATOR_HANDLE_PATTERN = /^@?[A-Za-z0-9._]{2,30}$/;

export default function BrandCampaignOverviewPage() {
  const router = useRouter();
  const {
    campaignId,
    campaignsLoaded,
    campaignNotFound,
    searchQuery,
    setSearchQuery,
    sessions,
    kpis,
    isLoading,
    periodDays,
    setPeriodDays,
    refreshCampaign,
    takeoverSessionById,
    targetMaxCpeIdr,
  } = useBrandPortal();
  const cpeThreshold = targetMaxCpeIdr > 0 ? targetMaxCpeIdr : 500;

  const isPlaceholderCampaign =
    campaignId === "demo" || campaignId === "new";

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteHandle, setInviteHandle] = useState("@kreator");
  const [inviteDeliverable, setInviteDeliverable] = useState(DELIVERABLE_PRESETS[0]);
  const [inviteBrief, setInviteBrief] = useState(
    "Ulasan produk autentik dengan fokus manfaat harian dan ajakan diskusi di komentar."
  );
  const [inviteInitialAsk, setInviteInitialAsk] = useState("0");
  const [inviteError, setInviteError] = useState("");
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.days === periodDays)?.label ??
    "30 Hari Terakhir";

  // Modal konfirmasi Takeover baris sesi
  const [takeoverTarget, setTakeoverTarget] =
    useState<BrandNegotiationSession | null>(null);
  const [takeoverSubmitting, setTakeoverSubmitting] = useState(false);
  const [takeoverError, setTakeoverError] = useState("");

  useEscapeKey(Boolean(takeoverTarget) || inviteOpen, () => {
    if (takeoverTarget) {
      if (!takeoverSubmitting) {
        setTakeoverTarget(null);
        setTakeoverError("");
      }
    } else if (inviteOpen) {
      if (!inviteSubmitting) {
        setInviteOpen(false);
      }
    }
  });

  const normalizedQuery = searchQuery.trim().toLowerCase().replace(/^@/, '');
  const filteredSessions = sessions.filter((item) => {
    if (!normalizedQuery) return true;
    const normalizedHandle = item.creatorHandle.toLowerCase().replace(/^@/, '');
    return (
      item.sessionName.toLowerCase().includes(normalizedQuery) ||
      normalizedHandle.includes(normalizedQuery) ||
      item.creatorHandle.toLowerCase().includes(normalizedQuery) ||
      item.status.toLowerCase().includes(normalizedQuery) ||
      item.tradeOff.toLowerCase().includes(normalizedQuery)
    );
  });

  // Build KPI cards from real data
  const kpiCards = kpis ? [
    {
      id: "kpi-creators",
      label: "Total Kreator",
      value: String(kpis.totalCreators),
      sublabel: kpis.activeNegotiations > 0 ? `+${kpis.activeNegotiations} aktif (${periodLabel})` : `Periode: ${periodLabel}`,
      tone: "violet" as const,
    },
    {
      id: "kpi-hitl",
      label: "Menunggu Persetujuan",
      value: String(kpis.pendingHitl).padStart(2, "0"),
      sublabel: kpis.pendingHitl > 0 ? `Perlu persetujuan (${periodLabel})` : `Tidak ada antrean (${periodLabel})`,
      tone: kpis.pendingHitl > 0 ? "amber" as const : "slate" as const,
    },
    {
      id: "kpi-cpe",
      label: "Avg CPE Tervalidasi",
      value: kpis.avgCpe > 0 ? formatIdr(kpis.avgCpe) : "—",
      sublabel: `Target maks. ${formatIdr(kpis.targetCpe)}`,
      tone: (kpis.avgCpe > 0 && kpis.avgCpe <= kpis.targetCpe) ? "emerald" as const : "slate" as const,
    },
    {
      id: "kpi-tradeoff",
      label: "Benefit Non-Tunai",
      value: kpis.tradeoffPercentage > 0 ? `${kpis.tradeoffPercentage}%` : "0%",
      sublabel: "Kompensasi non-tunai",
      tone: "slate" as const,
    },
  ] : [];

  // Calculate trade-off summary from sessions
  const tradeoffMap = new Map<string, number>();
  sessions.forEach(session => {
    if (session.tradeOff && session.tradeOff !== "Belum ada" && session.tradeOff !== "Tidak ada") {
      tradeoffMap.set(session.tradeOff, (tradeoffMap.get(session.tradeOff) || 0) + 1);
    }
  });

  const totalWithTradeoff = Array.from(tradeoffMap.values()).reduce((sum, count) => sum + count, 0);
  const tradeoffSummary = Array.from(tradeoffMap.entries()).map(([label, count]) => ({
    id: label.toLowerCase().replace(/\s+/g, '-'),
    label,
    sessionCount: count,
    percentage: totalWithTradeoff > 0 ? Math.round((count / totalWithTradeoff) * 100) : 0,
  })).sort((a, b) => b.percentage - a.percentage);

  function openInviteModal() {
    setInviteError("");
    setGeneratedLink(null);
    setInviteCopied(false);
    setInviteOpen(true);
  }

  async function handleGenerateMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inviteSubmitting) return;

    const cleaned = inviteHandle.trim();
    if (!cleaned) {
      setInviteError("Masukkan handle kreator terlebih dahulu.");
      return;
    }
    if (!CREATOR_HANDLE_PATTERN.test(cleaned)) {
      setInviteError(
        "Format handle kreator tidak valid. Gunakan huruf, angka, titik, atau garis bawah (2–30 karakter)."
      );
      return;
    }

    const askValue = inviteInitialAsk.trim() === "" ? 0 : Number(inviteInitialAsk);
    if (!Number.isFinite(askValue) || askValue < 0) {
      setInviteError("Penawaran awal harus berupa angka 0 atau lebih.");
      return;
    }

    setInviteError("");
    setInviteCopied(false);
    setGeneratedLink(null);
    setInviteSubmitting(true);

    try {
      const res = await apiFetch(
        `/api/campaigns/${encodeURIComponent(campaignId)}/negotiations`,
        {
          method: "POST",
          body: JSON.stringify({
            creatorHandle: cleaned,
            initialAsk: Math.round(askValue),
            deliverables: inviteDeliverable ? [inviteDeliverable] : [],
            brief: inviteBrief.trim() || undefined,
          }),
        }
      );

      if (res.status === 401) {
        handleUnauthorized(router);
        setInviteError("Sesi Anda telah berakhir. Silakan masuk kembali.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInviteError(data?.error || "Gagal membuat link negosiasi");
        return;
      }
      if (!data?.token) {
        setInviteError("Respons server tidak valid. Coba lagi.");
        return;
      }

      setGeneratedLink(`/negotiate/${data.token}`);
      refreshCampaign();
    } catch {
      setInviteError("Koneksi gagal. Coba lagi.");
    } finally {
      setInviteSubmitting(false);
    }
  }

  async function handleCopyMagicLink() {
    if (!generatedLink) return;
    const fullUrl = `${window.location.origin}${generatedLink}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 2000);
    } catch {
      setInviteCopied(false);
    }
  }

  async function confirmTakeover() {
    if (!takeoverTarget || takeoverSubmitting) return;
    setTakeoverError("");
    setTakeoverSubmitting(true);
    const result = await takeoverSessionById(takeoverTarget.id);
    setTakeoverSubmitting(false);
    if (!result.ok) {
      setTakeoverError(result.error);
      return;
    }
    setTakeoverTarget(null);
  }

  if (!campaignsLoaded || isPlaceholderCampaign) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-[13px] text-[#526075]">
          {isPlaceholderCampaign ? "Mengalihkan ke dashboard..." : "Memuat kampanye..."}
        </p>
      </div>
    );
  }

  if (campaignNotFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-6">
        <div className="max-w-md w-full text-center space-y-4">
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Ringkasan Kampanye
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Pantau biaya per interaksi (CPE), benefit non-tunai, dan seluruh
            negosiasi yang sedang berjalan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="brand-period-select">
            Filter periode
          </label>
          <select
            id="brand-period-select"
            value={String(periodDays)}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="h-[44px] rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#374151] focus:border-[#6D28D9] focus:outline-none"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.days} value={option.days}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openInviteModal}
            className="inline-flex items-center gap-1.5 min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] active:bg-[#4C1D95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Undang Kreator</span>
          </button>
        </div>
      </div>

      <section
        aria-label="Ringkasan metrik kampanye"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {isLoading ? (
          // Loading skeleton for KPI cards
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-[14px] bg-white border border-[#EAECEF] p-4 space-y-3 animate-pulse">
              <div className="h-3 bg-slate-200 rounded w-24" />
              <div className="h-8 bg-slate-200 rounded w-16" />
              <div className="h-3 bg-slate-200 rounded w-32" />
            </div>
          ))
        ) : kpiCards.length > 0 ? (
          kpiCards.map((kpi) => (
            <KpiCard
              key={kpi.id}
              label={kpi.label}
              value={kpi.value}
              sublabel={kpi.sublabel}
              tone={kpi.tone}
            />
          ))
        ) : (
          <div className="col-span-full rounded-[14px] bg-white border border-[#EAECEF] p-6 text-center">
            <p className="text-[13px] text-[#526075]">Belum ada metrik kampanye untuk ditampilkan.</p>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8">
          <BrandCpeChart />
        </div>

        <div className="xl:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Benefit Non-Tunai
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Tambahan non-tunai yang dipakai untuk menjaga biaya tunai tetap
              aman ({periodLabel.toLowerCase()}).
            </p>
          </div>

          {tradeoffSummary.length > 0 ? (
            <>
              <div className="space-y-4">
                {tradeoffSummary.map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-medium text-[#111827] truncate">
                        {item.label}
                      </span>
                      <span className="font-semibold text-[#5B21B6] tabular-nums shrink-0">
                        {item.percentage}% ({item.sessionCount} sesi)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EEF0F6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#6D28D9]"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-2">
                <div className="border-t border-[#F1F3F7] pt-3.5">
                  <p className="text-[12px] leading-relaxed text-[#475569]">
                    <span className="font-semibold text-[#111827] block mb-1">
                      Penghematan Tunai
                    </span>
                    {totalWithTradeoff} dari {sessions.length} negosiasi menggunakan benefit non-tunai untuk menjaga CPE tetap rendah.
                  </p>
                </div>

                <div className="border-t border-[#F1F3F7] pt-3 flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-[#526075]">Atur benefit & batas tawar</span>
                  <Link
                    href={`/dashboard/campaigns/${campaignId}/agent-brain`}
                    className="inline-flex items-center min-h-[44px] font-semibold text-[#5B21B6] hover:underline whitespace-nowrap"
                  >
                    Atur Negosiasi
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-3">
                <ChartColumn
                  className="w-5 h-5 text-[#6D28D9]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <p className="text-[13px] font-medium text-[#111827] mb-1">
                Belum Ada Benefit Non-Tunai
              </p>
              <p className="text-[12px] text-[#526075] mb-4">
                Benefit akan muncul setelah ada negosiasi yang menggunakan trade-off.
              </p>
              <Link
                href={`/dashboard/campaigns/${campaignId}/agent-brain`}
                className="inline-flex items-center min-h-[44px] text-[12px] font-semibold text-[#5B21B6] hover:underline"
              >
                Atur Aturan Trade-Off
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#F1F3F7]">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Negosiasi Terbaru
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Pantau status negosiasi, perkiraan CPE, atau ambil alih chat kapan
              saja.
            </p>
          </div>
          <Link
            href={`/dashboard/campaigns/${campaignId}/hitl`}
            className="inline-flex items-center min-h-[44px] text-[12px] font-semibold text-[#5B21B6] hover:underline shrink-0"
          >
            Tinjau Antrean
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F1F3F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#526075]">
                <th className="py-3 px-5">Kreator</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Nominal Publik</th>
                <th className="py-3 px-4">Proyeksi CPE</th>
                <th className="py-3 px-4">Benefit Non-Tunai</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F7] text-[13px]">
              {isLoading ? (
                // Loading skeleton for table rows
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3.5 px-5">
                      <div className="h-4 bg-slate-200 rounded w-32" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-6 bg-slate-200 rounded-full w-24" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-200 rounded w-24" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-200 rounded w-20" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-200 rounded w-28" />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="h-4 bg-slate-200 rounded w-16 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredSessions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center space-y-3"
                  >
                    {searchQuery.trim() ? (
                      <>
                        <p className="text-[#526075]">
                          Tidak ada sesi yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="text-[12px] font-semibold text-[#5B21B6] hover:underline"
                        >
                          Tampilkan semua sesi
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-center mb-3">
                          <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                            <MessageSquare
                              className="w-5 h-5 text-[#6D28D9]"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                        <p className="text-[13px] font-medium text-[#111827]">
                          Belum Ada Negosiasi
                        </p>
                        <p className="text-[12px] text-[#526075] max-w-sm mx-auto">
                          Undang kreator pertama untuk memulai negosiasi otomatis dengan AI guardrail.
                        </p>
                        <button
                          type="button"
                          onClick={openInviteModal}
                          className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-[#6D28D9] px-4 text-[12px] font-semibold text-white hover:bg-[#5B21B6] transition-colors mt-2"
                        >
                          <Plus size={14} strokeWidth={2} aria-hidden="true" />
                          <span>Undang Kreator</span>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ) : (
                filteredSessions.map((row) => {
                  const canTakeover =
                    row.status === "NEGOTIATING" ||
                    row.status === "PENDING_APPROVAL";

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-[#FAFAFC] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#111827] whitespace-nowrap">
                        {row.sessionName}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                        {formatIdr(row.publicFeeIdr)}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <span
                          className={
                            row.projectedCpeIdr <= cpeThreshold
                              ? "font-semibold text-[#047857]"
                              : "font-semibold text-[#BE123C]"
                          }
                        >
                          {formatIdr(row.projectedCpeIdr)} / eng.
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#4B5563]">
                        {row.tradeOff}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3.5">
                          <Link
                            href={`/dashboard/campaigns/${campaignId}/hitl`}
                            className="inline-flex items-center min-h-[44px] px-1 text-[12px] font-semibold text-[#5B21B6] hover:underline"
                          >
                            Tinjau
                          </Link>
                          {canTakeover ? (
                            <button
                              type="button"
                              onClick={() => {
                                setTakeoverError("");
                                setTakeoverTarget(row);
                              }}
                              className="inline-flex items-center min-h-[44px] px-1 text-[12px] font-medium text-[#526075] hover:text-[#111827] transition-colors"
                            >
                              Ambil Alih
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#64748B]">
                              {row.status === "AGREED"
                                ? "Selesai"
                                : row.status === "INVITED"
                                  ? "Menunggu Kreator"
                                  : row.status === "REJECTED"
                                    ? "Ditolak"
                                    : "Ditangani"}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Buat Magic Link Kreator */}
      {inviteOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-kreator-title"
          onClick={() => {
            if (!inviteSubmitting) setInviteOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="invite-kreator-title"
                  className="text-[16px] font-semibold text-[#111827]"
                >
                  Buat Magic Link Kreator
                </h2>
                <p className="text-[12px] text-[#526075] mt-0.5">
                  Kreator masuk langsung tanpa login dan tanpa akses ke batas anggaran
                  internal Brand.
                </p>
              </div>
              <button
                type="button"
                disabled={inviteSubmitting}
                onClick={() => setInviteOpen(false)}
                aria-label="Tutup modal buat tautan"
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleGenerateMagicLink} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-handle-input"
                  className="block text-[12px] font-medium text-[#374151]"
                >
                  Handle Kreator
                </label>
                <input
                  id="invite-handle-input"
                  type="text"
                  value={inviteHandle}
                  disabled={inviteSubmitting}
                  onChange={(e) => {
                    setInviteHandle(e.target.value);
                    if (inviteError) setInviteError("");
                  }}
                  placeholder="@kreator"
                  className="w-full h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#111827] placeholder:text-[#64748B] focus:border-[#6D28D9] focus:outline-none disabled:opacity-60"
                />
                {inviteError ? (
                  <p role="alert" className="text-[12px] text-[#BE123C]">
                    {inviteError}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-deliverable-select"
                  className="block text-[12px] font-medium text-[#374151]"
                >
                  Paket Deliverable
                </label>
                <select
                  id="invite-deliverable-select"
                  value={inviteDeliverable}
                  disabled={inviteSubmitting}
                  onChange={(e) => setInviteDeliverable(e.target.value)}
                  className="w-full h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none disabled:opacity-60"
                >
                  {DELIVERABLE_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-initial-ask-input"
                  className="block text-[12px] font-medium text-[#374151]"
                >
                  Estimasi Rate Card Awal Kreator (Opsional)
                </label>
                <input
                  id="invite-initial-ask-input"
                  type="number"
                  min={0}
                  step={100000}
                  value={inviteInitialAsk}
                  disabled={inviteSubmitting}
                  onChange={(e) => {
                    setInviteInitialAsk(e.target.value);
                    if (inviteError) setInviteError("");
                  }}
                  placeholder="0"
                  className="w-full h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#111827] tabular-nums placeholder:text-[#64748B] focus:border-[#6D28D9] focus:outline-none disabled:opacity-60"
                />
                <p className="text-[11px] text-[#64748B]">
                  Penawaran pembuka dari AI dihitung otomatis sesuai plafon kampanye.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-brief-input"
                  className="block text-[12px] font-medium text-[#374151]"
                >
                  Brief Singkat
                </label>
                <textarea
                  id="invite-brief-input"
                  rows={2}
                  value={inviteBrief}
                  disabled={inviteSubmitting}
                  onChange={(e) => setInviteBrief(e.target.value)}
                  className="w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#64748B] focus:border-[#6D28D9] focus:outline-none resize-none disabled:opacity-60"
                />
              </div>

              {generatedLink ? (
                <div className="pt-3 border-t border-[#F1F3F7] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-medium text-[#047857]">
                      Tautan siap dibagikan untuk {inviteHandle.trim()}
                    </span>
                    <span className="text-[#526075] tabular-nums">
                      {generatedLink}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMagicLink}
                      className="inline-flex items-center gap-1.5 min-h-[44px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#F8FAFC]"
                    >
                      {inviteCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#526075]" aria-hidden="true" />
                      )}
                      <span>{inviteCopied ? "Tautan Disalin" : "Salin Tautan"}</span>
                    </button>

                    <a
                      href={generatedLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6]"
                    >
                      <span>Buka Pratinjau</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={inviteSubmitting}
                    onClick={() => setInviteOpen(false)}
                    className="min-h-[44px] rounded-[10px] border border-[#E2E8F0] px-3.5 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={inviteSubmitting}
                    className="min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {inviteSubmitting ? "Membuat Tautan..." : "Buat Tautan"}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Konfirmasi Takeover Manual */}
      {takeoverTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="takeover-confirm-title"
          onClick={() => {
            if (!takeoverSubmitting) {
              setTakeoverTarget(null);
              setTakeoverError("");
            }
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-4"
          >
            <div>
              <h2
                id="takeover-confirm-title"
                className="text-[16px] font-semibold text-[#111827]"
              >
                Ambil Alih Sesi Manual?
              </h2>
              <p className="text-[13px] text-[#526075] mt-1 leading-relaxed">
                Balasan otomatis AI untuk{" "}
                <span className="font-semibold text-[#111827]">
                  {takeoverTarget.sessionName}
                </span>{" "}
                akan dijeda dan status dipindahkan ke{" "}
                <span className="font-semibold text-[#BE123C]">ESCALATED</span>.
              </p>
              {takeoverError ? (
                <p role="alert" className="text-[12.5px] text-[#BE123C] mt-3">
                  {takeoverError}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={takeoverSubmitting}
                onClick={() => {
                  setTakeoverTarget(null);
                  setTakeoverError("");
                }}
                className="min-h-[40px] rounded-[10px] border border-[#E2E8F0] px-3.5 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={takeoverSubmitting}
                onClick={confirmTakeover}
                className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {takeoverSubmitting ? "Mengambil Alih..." : "Ya, Ambil Alih"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
