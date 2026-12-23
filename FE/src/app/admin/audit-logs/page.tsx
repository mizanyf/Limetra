"use client";

import { useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import {
  ADMIN_GLOBAL_AUDIT_LOGS,
  type AdminGlobalAuditEntry,
} from "@/lib/mock/admin.mock";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";

type GlobalCategoryFilter = "ALL" | AdminGlobalAuditEntry["category"];

export default function AdminAuditLogsPage() {
  const { searchQuery } = useAdminPortal();
  const [category, setCategory] = useState<GlobalCategoryFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string>(
    ADMIN_GLOBAL_AUDIT_LOGS[0].id
  );

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = ADMIN_GLOBAL_AUDIT_LOGS.filter((row) => {
    if (category !== "ALL" && row.category !== category) return false;
    if (!normalized) return true;
    return (
      row.id.toLowerCase().includes(normalized) ||
      row.campaign.toLowerCase().includes(normalized) ||
      row.session.toLowerCase().includes(normalized) ||
      row.summary.toLowerCase().includes(normalized)
    );
  });

  const activeEntry =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  function handleExportCsv() {
    const header = "ID,Waktu,Kampanye,Sesi,Kategori,Ringkasan,Status,Hash";
    const rows = filtered.map((r) =>
      [
        r.id,
        r.fullTimestamp,
        r.campaign,
        r.session,
        r.category,
        `"${r.summary.replace(/"/g, '""')}"`,
        r.status,
        r.hash,
      ].join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "limetra-global-audit-logs.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Global Audit Logs
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Catatan audit kronologis lintas kampanye untuk verifikasi guardrail
            dan otorisasi HITL.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
        >
          <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Ekspor Ledger CSV</span>
        </button>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Total Event Global"
          value="1.284"
          sublabel="Seluruh kampanye aktif"
          tone="slate"
        />
        <KpiCard
          label="Insiden Pre-LLM Diblokir"
          value="19"
          sublabel="Prompt injection ditahan"
          tone="rose"
        />
        <KpiCard
          label="Kebocoran Plafon Rahasia"
          value="0"
          sublabel="Isolasi penuh 100%"
          tone="emerald"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kategori audit global"
            className="flex flex-wrap items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "PRE_LLM_BLOCK", label: "Pre-LLM" },
                { id: "CPE_CHECK", label: "CPE Check" },
                { id: "HITL_APPROVE", label: "HITL" },
                { id: "KILL_SWITCH", label: "Kill-Switch" },
              ] as { id: GlobalCategoryFilter; label: string }[]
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
                  <th className="py-3 px-3">Kampanye</th>
                  <th className="py-3 px-3">Sesi</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Ringkasan Event</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F7] text-[12.5px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 px-4 text-center text-[#526075]"
                    >
                      Tidak ada log audit global yang cocok dengan filter saat
                      ini.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => {
                    const selected = activeEntry?.id === row.id;
                    return (
                      <tr
                        key={row.id}
                        tabIndex={0}
                        onClick={() => setSelectedId(row.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(row.id);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                          selected ? "bg-[#FAF9FF]" : "hover:bg-[#FAFAFC]"
                        }`}
                      >
                        <td className="py-3.5 px-4 text-[#526075] tabular-nums whitespace-nowrap">
                          {row.time}
                        </td>
                        <td className="py-3.5 px-3 text-[#374151] whitespace-nowrap">
                          {row.campaign}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#111827] whitespace-nowrap">
                          {row.session}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#5B21B6] whitespace-nowrap">
                          {row.category}
                        </td>
                        <td className="py-3.5 px-3 text-[#374151]">
                          {row.summary}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <StatusPill status={row.status} />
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
                  Inspektor Audit Global
                </p>
                <h2 className="text-[16px] font-semibold text-[#111827] tabular-nums mt-0.5">
                  {activeEntry.id}
                </h2>
              </div>

              <dl className="space-y-2.5 pb-4 border-b border-[#F1F3F7] text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Timestamp</dt>
                  <dd className="font-semibold text-[#111827] tabular-nums text-right">
                    {activeEntry.fullTimestamp}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Kampanye & Sesi</dt>
                  <dd className="font-semibold text-[#111827] text-right">
                    {activeEntry.campaign}, {activeEntry.session}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Keputusan</dt>
                  <dd className="font-semibold text-[#5B21B6] text-right">
                    {activeEntry.decisionLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526075]">Hash Verifikasi</dt>
                  <dd className="font-semibold text-[#111827] tabular-nums text-right">
                    {activeEntry.hash}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#047857]">
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Verifikasi Isolasi Plafon</span>
                </div>
                <p className="text-[12.5px] text-[#374151] leading-relaxed">
                  {activeEntry.isolationMessage}
                </p>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-[#526075]">
              Pilih baris log untuk menampilkan detail audit.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
