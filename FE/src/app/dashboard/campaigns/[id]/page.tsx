"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Plus, X } from "lucide-react";
import {
  BRAND_KPIS,
  BRAND_TRADEOFF_SUMMARY,
  type BrandNegotiationSession,
} from "@/lib/mock/brand.mock";
import { formatIdr } from "@/lib/mock/types";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { BrandCpeChart } from "@/components/brand/BrandCpeChart";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

const DELIVERABLE_PRESETS = [
  "1x TikTok Video (45 hingga 60 detik) + 2x Instagram Story",
  "1x Instagram Reels + 2x Instagram Story + 1x Revisi Minor",
  "2x TikTok Video + Paid Ads Whitelisting 30 Hari",
];

export default function BrandCampaignOverviewPage() {
  const {
    campaignId,
    searchQuery,
    setSearchQuery,
    sessions,
    pendingHitlCount,
    takeoverSessionById,
  } = useBrandPortal();

  const [validating, setValidating] = useState(true);
  const [campaignValid, setCampaignValid] = useState(false);

  // Validate campaign exists
  useEffect(() => {
    async function validateCampaign() {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns/${encodeURIComponent(campaignId)}`, {
          credentials: "include"
        });
        if (res.ok) {
          setCampaignValid(true);
        } else {
          window.location.replace('/dashboard');
        }
      } catch {
        window.location.replace('/dashboard');
      } finally {
        setValidating(false);
      }
    }
    validateCampaign();
  }, [campaignId]);

  const [period, setPeriod] = useState("30 Hari Terakhir");

  // Modal Buat Magic Link Kreator
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteHandle, setInviteHandle] = useState("@kreator");
  const [inviteDeliverable, setInviteDeliverable] = useState(DELIVERABLE_PRESETS[0]);
  const [inviteBrief, setInviteBrief] = useState(
    "Ulasan produk autentik dengan fokus manfaat harian dan ajakan diskusi di komentar."
  );
  const [inviteError, setInviteError] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Modal konfirmasi Takeover baris sesi
  const [takeoverTarget, setTakeoverTarget] =
    useState<BrandNegotiationSession | null>(null);

  useEffect(() => {
    function handleEsc(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (takeoverTarget) {
        setTakeoverTarget(null);
      } else if (inviteOpen) {
        setInviteOpen(false);
      }
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [inviteOpen, takeoverTarget]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSessions = sessions.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.sessionName.toLowerCase().includes(normalizedQuery) ||
      item.creatorHandle.toLowerCase().includes(normalizedQuery) ||
      item.status.toLowerCase().includes(normalizedQuery) ||
      item.tradeOff.toLowerCase().includes(normalizedQuery)
    );
  });

  const kpis = BRAND_KPIS.map((kpi) =>
    kpi.id === "kpi-hitl"
      ? { ...kpi, value: String(pendingHitlCount).padStart(2, "0") }
      : kpi
  );

  function openInviteModal() {
    setInviteError("");
    setGeneratedLink(null);
    setInviteCopied(false);
    setInviteOpen(true);
  }

  async function handleGenerateMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = inviteHandle.trim();
    if (!cleaned) {
      setInviteError("Masukkan handle kreator terlebih dahulu.");
      return;
    }
    setInviteError("");
    setInviteCopied(false);
    
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns/${campaignId}/negotiations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorHandle: cleaned }),
        credentials: "include"
      });
      
      if (!res.ok) {
        setInviteError("Gagal membuat link negosiasi");
        return;
      }
      
      const data = await res.json();
      setGeneratedLink(`/negotiate/${data.token}`);
    } catch {
      setInviteError("Koneksi gagal");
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

  function confirmTakeover() {
    if (!takeoverTarget) return;
    takeoverSessionById(takeoverTarget.id);
    setTakeoverTarget(null);
  }

  if (validating) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-slate-600">Memvalidasi kampanye...</p>
      </div>
    );
  }

  if (!campaignValid) {
    return null; // Will redirect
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
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-[40px] rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#374151] focus:border-[#6D28D9] focus:outline-none"
          >
            <option value="7 Hari Terakhir">7 Hari Terakhir</option>
            <option value="30 Hari Terakhir">30 Hari Terakhir</option>
            <option value="90 Hari Terakhir">90 Hari Terakhir</option>
          </select>

          <button
            type="button"
            onClick={openInviteModal}
            className="inline-flex items-center gap-1.5 h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] active:bg-[#4C1D95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors"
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
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.id}
            label={kpi.label}
            value={kpi.value}
            sublabel={kpi.sublabel}
            tone={kpi.tone}
          />
        ))}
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
              aman ({period.toLowerCase()}).
            </p>
          </div>

          <div className="space-y-4">
            {BRAND_TRADEOFF_SUMMARY.map((item) => (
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

          <div className="space-y-3.5 pt-1">
            <div className="border-t border-[#F1F3F7] pt-3.5 text-[12px] leading-relaxed text-[#475569]">
              <span className="font-semibold text-[#111827]">
                Penghematan Tunai:
              </span>{" "}
              8 dari 12 negosiasi tetap di bawah target CPE berkat tambahan
              benefit non-tunai.
            </div>

            <div className="pt-3 border-t border-[#F1F3F7] flex items-center justify-between text-[12px]">
              <span className="text-[#526075]">Atur benefit & batas tawar</span>
              <Link
                href={`/dashboard/campaigns/${campaignId}/agent-brain`}
                className="font-semibold text-[#5B21B6] hover:underline"
              >
                Atur Negosiasi
              </Link>
            </div>
          </div>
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
            className="text-[12px] font-semibold text-[#5B21B6] hover:underline shrink-0"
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
              {filteredSessions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-[#526075] space-y-2"
                  >
                    <p>
                      Tidak ada sesi yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-[12px] font-semibold text-[#5B21B6] hover:underline"
                    >
                      Tampilkan semua sesi
                    </button>
                  </td>
                </tr>
              ) : (
                filteredSessions.map((row) => {
                  const canTakeover =
                    row.status !== "ESCALATED" && row.status !== "AGREED";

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
                            row.projectedCpeIdr <= 500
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
                            className="text-[12px] font-semibold text-[#5B21B6] hover:underline"
                          >
                            Tinjau
                          </Link>
                          {canTakeover ? (
                            <button
                              type="button"
                              onClick={() => setTakeoverTarget(row)}
                              className="text-[12px] font-medium text-[#526075] hover:text-[#111827] transition-colors"
                            >
                              Ambil Alih
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#64748B]">
                              {row.status === "AGREED" ? "Selesai" : "Ditangani"}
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
          onClick={() => setInviteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-5"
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
                onClick={() => setInviteOpen(false)}
                aria-label="Tutup modal buat tautan"
                className="min-h-[36px] min-w-[36px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6]"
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
                  onChange={(e) => {
                    setInviteHandle(e.target.value);
                    if (inviteError) setInviteError("");
                  }}
                  placeholder="@kreator"
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#111827] placeholder:text-[#64748B] focus:border-[#6D28D9] focus:outline-none"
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
                  onChange={(e) => setInviteDeliverable(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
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
                  htmlFor="invite-brief-input"
                  className="block text-[12px] font-medium text-[#374151]"
                >
                  Brief Singkat
                </label>
                <textarea
                  id="invite-brief-input"
                  rows={2}
                  value={inviteBrief}
                  onChange={(e) => setInviteBrief(e.target.value)}
                  className="w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#64748B] focus:border-[#6D28D9] focus:outline-none resize-none"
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
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#F8FAFC]"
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
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6]"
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
                    onClick={() => setInviteOpen(false)}
                    className="min-h-[40px] rounded-[10px] border border-[#E2E8F0] px-3.5 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6]"
                  >
                    Buat Tautan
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
          onClick={() => setTakeoverTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-4"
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
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTakeoverTarget(null)}
                className="min-h-[40px] rounded-[10px] border border-[#E2E8F0] px-3.5 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmTakeover}
                className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6]"
              >
                Ya, Ambil Alih
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
