"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { BRAND_AUDIT_LOGS, type BrandAuditLogEntry } from "@/lib/mock/brand.mock";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

type CategoryFilter = "ALL" | BrandAuditLogEntry["category"];

export default function BrandAuditPage() {
  const { searchQuery } = useBrandPortal();
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string>(BRAND_AUDIT_LOGS[0].id);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = BRAND_AUDIT_LOGS.filter((entry) => {
    if (category !== "ALL" && entry.category !== category) return false;
    if (!normalized) return true;
    return (
      entry.sessionName.toLowerCase().includes(normalized) ||
      entry.summary.toLowerCase().includes(normalized) ||
      entry.id.toLowerCase().includes(normalized)
    );
  });

  const activeEntry =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Riwayat Audit Kampanye
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Catatan lengkap setiap pemeriksaan CPE, pesan yang ditahan otomatis,
          dan persetujuan manual tim Anda.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Total Event Kampanye"
          value="148"
          sublabel="Tercatat kronologis"
          tone="slate"
        />
        <KpiCard
          label="Pesan Ditahan"
          value="03"
          sublabel="Pesan manipulatif ditahan"
          tone="rose"
        />
        <KpiCard
          label="Kebocoran Anggaran"
          value="0"
          sublabel="Isolasi penuh di luar AI"
          tone="emerald"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kategori audit log"
            className="flex flex-wrap items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "PRE_LLM_BLOCK", label: "Pesan Ditahan" },
                { id: "CPE_CHECK", label: "Cek CPE" },
                { id: "TRADE_OFF", label: "Benefit Non-Tunai" },
                { id: "HITL_APPROVE", label: "Persetujuan" },
              ] as { id: CategoryFilter; label: string }[]
            ).map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.id)}
                  className={`min-h-[44px] py-3 text-[12px] border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? "border-[#6D28D9] text-[#111827] font-semibold"
                      : "border-transparent text-[#526075] hover:text-[#111827] font-medium"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F1F3F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#526075]">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Sesi</th>
                  <th className="py-3 px-4">Ringkasan Event</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F7] text-[12.5px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-10 px-4 text-center text-[#526075]"
                    >
                      Tidak ada event audit yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => {
                    const selected = activeEntry?.id === entry.id;
                    return (
                      <tr
                        key={entry.id}
                        tabIndex={0}
                        onClick={() => setSelectedId(entry.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(entry.id);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                          selected ? "bg-[#FAF9FF]" : "hover:bg-[#FAFAFC]"
                        }`}
                      >
                        <td className="py-3.5 px-4 text-[#526075] tabular-nums whitespace-nowrap">
                          {entry.timestamp}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#111827] whitespace-nowrap">
                          {entry.sessionName}
                        </td>
                        <td className="py-3.5 px-4 text-[#374151]">
                          {entry.summary}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <StatusPill status={entry.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-4">
          {activeEntry ? (
            <>
              <div className="pb-3 border-b border-[#F1F3F7]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
                  Inspektor Event Kampanye
                </p>
                <h2 className="text-[16px] font-semibold text-[#111827] tabular-nums mt-0.5">
                  {activeEntry.id}
                </h2>
              </div>

              <dl className="space-y-2.5 pb-4 border-b border-[#F1F3F7] text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Waktu</dt>
                  <dd className="font-semibold text-[#111827] tabular-nums">
                    {activeEntry.timestamp} WIB
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Sesi</dt>
                  <dd className="font-semibold text-[#111827]">
                    {activeEntry.sessionName}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Kategori</dt>
                  <dd className="font-semibold text-[#5B21B6]">
                    {activeEntry.category}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Hash Verifikasi</dt>
                  <dd className="font-semibold text-[#111827] tabular-nums">
                    {activeEntry.hash}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#047857]">
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Verifikasi Kerahasiaan Anggaran</span>
                </div>
                <p className="text-[12.5px] text-[#374151] leading-relaxed">
                  {activeEntry.isolationNote}
                </p>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-[#526075]">
              Pilih baris log untuk melihat detail inspeksi.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
