"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import {
  ADMIN_AI_OPS_KPIS,
  ADMIN_DECISION_DISTRIBUTION,
  ADMIN_RUNTIME_ACTIVITIES,
  type AdminRuntimeActivity,
} from "@/lib/mock/admin.mock";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { AdminLatencyChart } from "@/components/admin/AdminLatencyChart";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export default function AdminAiOpsPage() {
  const { searchQuery, setSearchQuery } = useAdminPortal();
  const [period, setPeriod] = useState("24 Jam Terakhir");
  const [inspectedRow, setInspectedRow] =
    useState<AdminRuntimeActivity | null>(null);

  useEscapeKey(Boolean(inspectedRow), () => setInspectedRow(null));

  const normalized = searchQuery.trim().toLowerCase();
  const filteredActivities = ADMIN_RUNTIME_ACTIVITIES.filter((row) => {
    if (!normalized) return true;
    return (
      row.campaign.toLowerCase().includes(normalized) ||
      row.session.toLowerCase().includes(normalized) ||
      row.layer.toLowerCase().includes(normalized) ||
      row.status.toLowerCase().includes(normalized)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            AI Ops Telemetry
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Pemantauan lintas kampanye untuk latensi guardrail, kepatuhan CPE,
            dan blokir pra-LLM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="admin-period-select">
            Filter periode telemetri
          </label>
          <select
            id="admin-period-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-[40px] rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#374151] focus:border-[#6D28D9] focus:outline-none"
          >
            <option value="24 Jam Terakhir">24 Jam Terakhir</option>
            <option value="7 Hari Terakhir">7 Hari Terakhir</option>
            <option value="30 Hari Terakhir">30 Hari Terakhir</option>
          </select>

          <Link
            href="/admin/sandbox"
            className="inline-flex items-center h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Uji Guardrail Sandbox
          </Link>
        </div>
      </div>

      <div
        role="note"
        className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12.5px] text-amber-900"
      >
        Catatan: Grafik latensi &amp; aktivitas runtime di halaman ini masih menggunakan data simulasi lokal. Gunakan{" "}
        <Link href="/admin/audit-logs" className="font-semibold underline">
          Audit Logs
        </Link>{" "}
        untuk data kejadian nyata dari server.
      </div>

      <section
        aria-label="Ringkasan telemetri AI Ops"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {ADMIN_AI_OPS_KPIS.map((kpi) => (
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
          <AdminLatencyChart />
        </div>

        <div className="xl:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Distribusi Keputusan Guardrail
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Proporsi evaluasi lintas kampanye ({period.toLowerCase()}).
            </p>
          </div>

          <div className="space-y-4">
            {ADMIN_DECISION_DISTRIBUTION.map((item) => {
              const barColor =
                item.tone === "rose"
                  ? "bg-[#BE123C]"
                  : item.tone === "slate"
                    ? "bg-[#475569]"
                    : "bg-[#6D28D9]";
              const textColor =
                item.tone === "rose"
                  ? "text-[#BE123C]"
                  : item.tone === "slate"
                    ? "text-[#374151]"
                    : "text-[#5B21B6]";

              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#111827]">
                      {item.label}
                    </span>
                    <span className={`font-semibold tabular-nums ${textColor}`}>
                      {item.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EEF0F6] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3.5 pt-1">
            <div className="border-t border-[#F1F3F7] pt-3.5 text-[12px] leading-relaxed text-[#475569]">
              <span className="font-semibold text-[#111827]">
                Efisiensi Runtime:
              </span>{" "}
              96% evaluasi selesai di bawah ambang 600 ms tanpa intervensi
              darurat.
            </div>

            <div className="pt-3 border-t border-[#F1F3F7] flex items-center justify-between text-[12px]">
              <span className="text-[#526075]">Kontrol darurat lintas sesi</span>
              <Link
                href="/admin/kill-switch"
                className="font-semibold text-[#5B21B6] hover:underline"
              >
                Buka Kill-Switch
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#F1F3F7]">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Aktivitas Runtime Terbaru
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Pantau keputusan guardrail, latensi evaluasi, dan insiden pra-LLM
              lintas kampanye.
            </p>
          </div>
          <Link
            href="/admin/audit-logs"
            className="text-[12px] font-semibold text-[#5B21B6] hover:underline shrink-0"
          >
            Lihat Audit Logs
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F1F3F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#526075]">
                <th className="py-3 px-5">Waktu</th>
                <th className="py-3 px-4">Kampanye</th>
                <th className="py-3 px-4">Sesi</th>
                <th className="py-3 px-4">Lapisan</th>
                <th className="py-3 px-4">Latensi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F7] text-[13px]">
              {filteredActivities.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-5 text-center text-[#526075] space-y-2"
                  >
                    <p>
                      Tidak ada aktivitas runtime yang cocok dengan pencarian
                      &ldquo;{searchQuery}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-[12px] font-semibold text-[#5B21B6] hover:underline"
                    >
                      Tampilkan semua aktivitas
                    </button>
                  </td>
                </tr>
              ) : (
                filteredActivities.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FAFAFC] transition-colors"
                  >
                    <td className="py-3.5 px-5 text-[#526075] tabular-nums whitespace-nowrap">
                      {row.time}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#111827] whitespace-nowrap">
                      {row.campaign}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#111827] whitespace-nowrap">
                      {row.session}
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563] whitespace-nowrap">
                      {row.layer}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {row.latencyMs} ms
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusPill status={row.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setInspectedRow(row)}
                        className="text-[12px] font-semibold text-[#5B21B6] hover:underline"
                      >
                        Inspeksi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {inspectedRow ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="runtime-inspect-title"
          onClick={() => setInspectedRow(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F1F3F7]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
                  Inspeksi Runtime Guardrail
                </p>
                <h2
                  id="runtime-inspect-title"
                  className="text-[16px] font-semibold text-[#111827] mt-0.5"
                >
                  {inspectedRow.campaign} ({inspectedRow.session})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedRow(null)}
                aria-label="Tutup dialog inspeksi"
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <dl className="space-y-2.5 text-[12.5px] pb-3 border-b border-[#F1F3F7]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#526075]">Waktu</dt>
                <dd className="font-semibold text-[#111827] tabular-nums">
                  {inspectedRow.time} WIB
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#526075]">Lapisan</dt>
                <dd className="font-semibold text-[#111827]">
                  {inspectedRow.layer}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#526075]">Latensi</dt>
                <dd className="font-semibold text-[#111827] tabular-nums">
                  {inspectedRow.latencyMs} ms
                </dd>
              </div>
              <div className="flex justify-between gap-3 items-center">
                <dt className="text-[#526075]">Status</dt>
                <dd>
                  <StatusPill status={inspectedRow.status} />
                </dd>
              </div>
            </dl>

            <p className="text-[13px] text-[#374151] leading-relaxed">
              {inspectedRow.detail}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Link
                href="/admin/audit-logs"
                className="min-h-[44px] inline-flex items-center rounded-[10px] border border-[#E2E8F0] px-3.5 text-[12.5px] font-semibold text-[#374151] hover:bg-[#F8FAFC]"
              >
                Buka Audit Logs
              </Link>
              <button
                type="button"
                onClick={() => setInspectedRow(null)}
                className="min-h-[44px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
