"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { formatIdr, formatNumberId } from "@/lib/mock/types";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";

type KolFilter = "ALL" | "TERKALIBRASI" | "ANOMALI";

function formatOptionalIdr(value?: number): string {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? formatIdr(value)
    : "—";
}

function formatOptionalCount(value?: number): string {
  return typeof value === "number" && Number.isFinite(value)
    ? formatNumberId(value)
    : "—";
}

export default function AdminMasterKolPage() {
  const { searchQuery, kolList, recalibrateKol, flagKolAnomaly, refresh } =
    useAdminPortal();
  const [filter, setFilter] = useState<KolFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string>(kolList[0]?.id ?? "");

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = kolList.filter((item) => {
    if (filter === "TERKALIBRASI" && item.calibrationStatus !== "TERKALIBRASI") {
      return false;
    }
    if (filter === "ANOMALI" && item.calibrationStatus !== "ANOMALI ER") {
      return false;
    }
    if (!normalized) return true;
    return (
      item.handle.toLowerCase().includes(normalized) ||
      item.niche.toLowerCase().includes(normalized) ||
      item.calibrationStatus.toLowerCase().includes(normalized)
    );
  });

  const activeKol =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  const anomalyCount = kolList.filter(
    (k) => k.calibrationStatus === "ANOMALI ER"
  ).length;
  const calibratedCount = kolList.filter(
    (k) => k.calibrationStatus === "TERKALIBRASI"
  ).length;
  const calibratedPct =
    kolList.length > 0
      ? Math.round((calibratedCount / kolList.length) * 100)
      : 0;

  const benchmarkValues = kolList
    .map((k) => k.benchmarkCpeIdr)
    .filter((v): v is number => typeof v === "number" && v > 0)
    .sort((a, b) => a - b);
  const medianBenchmark =
    benchmarkValues.length > 0
      ? benchmarkValues.length % 2 === 1
        ? benchmarkValues[(benchmarkValues.length - 1) / 2]
        : Math.round(
            (benchmarkValues[benchmarkValues.length / 2 - 1] +
              benchmarkValues[benchmarkValues.length / 2]) /
              2
          )
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Master KOL Directory
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Direktori metrik publik kreator dan kalibrasi benchmark CPE lintas
            kampanye.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-2 h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
        >
          <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total KOL Terindeks"
          value={String(kolList.length)}
          sublabel="Data Master KOL dari server"
          tone="violet"
        />
        <KpiCard
          label="Metrik Terkalibrasi"
          value={kolList.length > 0 ? `${calibratedPct}%` : "—"}
          sublabel={
            kolList.length > 0
              ? `${calibratedCount} dari ${kolList.length} KOL`
              : "Belum ada data KOL"
          }
          tone="emerald"
        />
        <KpiCard
          label="Flag Anomali ER"
          value={String(anomalyCount).padStart(2, "0")}
          sublabel="Perlu tinjauan manual"
          tone="amber"
        />
        <KpiCard
          label="Median Benchmark CPE"
          value={medianBenchmark !== null ? formatIdr(medianBenchmark) : "—"}
          sublabel="Benchmark lintas kampanye"
          tone="slate"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kalibrasi kreator"
            className="flex flex-wrap items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "TERKALIBRASI", label: "Terkalibrasi" },
                { id: "ANOMALI", label: "Anomali" },
              ] as { id: KolFilter; label: string }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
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
                  <th className="py-3 px-4">Handle</th>
                  <th className="py-3 px-3">Niche</th>
                  <th className="py-3 px-3">Avg Engagement</th>
                  <th className="py-3 px-3">Reference Rate</th>
                  <th className="py-3 px-3">Max Limit</th>
                  <th className="py-3 px-3">Benchmark CPE</th>
                  <th className="py-3 px-4 text-right">Kalibrasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F7] text-[12.5px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 px-4 text-center text-[#526075]"
                    >
                      {kolList.length === 0
                        ? "Belum ada data Master KOL di server."
                        : "Tidak ada kreator yang cocok dengan filter saat ini."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((kol) => {
                    const selected = activeKol?.id === kol.id;
                    return (
                      <tr
                        key={kol.id}
                        tabIndex={0}
                        onClick={() => setSelectedId(kol.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(kol.id);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                          selected ? "bg-[#FAF9FF]" : "hover:bg-[#FAFAFC]"
                        }`}
                      >
                        <td className="py-3.5 px-4 font-semibold text-[#111827] whitespace-nowrap">
                          {kol.handle}
                        </td>
                        <td className="py-3.5 px-3 text-[#4B5563] whitespace-nowrap">
                          {kol.niche}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatOptionalCount(kol.publicAvgEngagement)}
                        </td>
                        <td className="py-3.5 px-3 text-[#4B5563] tabular-nums whitespace-nowrap">
                          {formatOptionalIdr(kol.referenceRate)}
                        </td>
                        <td className="py-3.5 px-3 text-[#4B5563] tabular-nums whitespace-nowrap">
                          {formatOptionalIdr(kol.maxLimit)}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatOptionalIdr(kol.benchmarkCpeIdr)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <StatusPill status={kol.calibrationStatus} />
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
          {activeKol ? (
            <>
              <div className="pb-3 border-b border-[#F1F3F7]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
                  Profil Kalibrasi
                </p>
                <h2 className="text-[16px] font-semibold text-[#111827] mt-0.5">
                  {activeKol.handle}
                </h2>
                <p className="text-[12px] text-[#526075] mt-0.5">
                  {activeKol.niche || "Niche belum diisi"}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 pb-4 border-b border-[#F1F3F7]">
                <div>
                  <dt className="text-[11px] text-[#526075]">
                    Avg Engagement Publik
                  </dt>
                  <dd className="text-[15px] font-semibold text-[#047857] tabular-nums mt-0.5">
                    {formatOptionalCount(activeKol.publicAvgEngagement)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526075]">Benchmark CPE</dt>
                  <dd className="text-[15px] font-semibold text-[#5B21B6] tabular-nums mt-0.5">
                    {formatOptionalIdr(activeKol.benchmarkCpeIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526075]">Reference Rate</dt>
                  <dd className="text-[15px] font-semibold text-[#111827] tabular-nums mt-0.5">
                    {formatOptionalIdr(activeKol.referenceRate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526075]">Max Limit</dt>
                  <dd className="text-[15px] font-semibold text-[#111827] tabular-nums mt-0.5">
                    {formatOptionalIdr(activeKol.maxLimit)}
                  </dd>
                </div>
              </dl>

              <p className="text-[12px] text-[#526075] leading-relaxed pb-4 border-b border-[#F1F3F7]">
                Metrik publik dan kalibrasi benchmark tersimpan di Master KOL
                server. Data terkalibrasi tidak membagikan batas anggaran
                internal kampanye ke AI.
              </p>

              <div className="space-y-2 pb-4 border-b border-[#F1F3F7]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#526075]">
                  Riwayat 3 Sesi Terakhir
                </p>
                {activeKol.recentSessions &&
                activeKol.recentSessions.length > 0 ? (
                  <div className="divide-y divide-[#F1F3F7]">
                    {activeKol.recentSessions.map((ses, idx) => (
                      <div
                        key={idx}
                        className="py-2 first:pt-1 last:pb-0 flex items-center justify-between text-[12.5px]"
                      >
                        <span className="font-medium text-[#111827]">
                          {ses.campaign}
                        </span>
                        <span className="font-semibold text-[#047857] tabular-nums">
                          {formatIdr(ses.cpeIdr)} / eng.
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#526075]">
                    Belum ada riwayat sesi tercatat untuk kreator ini.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => recalibrateKol(activeKol.id)}
                  className="w-full min-h-[40px] rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
                >
                  Kalibrasi Ulang
                </button>
                <button
                  type="button"
                  onClick={() => flagKolAnomaly(activeKol.id)}
                  className="w-full min-h-[40px] rounded-[10px] border border-[#FECDD3] bg-[#FFF1F2] text-[13px] font-semibold text-[#BE123C] hover:bg-[#FFE4E6] transition-colors"
                >
                  Tandai Anomali
                </button>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-[#526075]">
              Pilih kreator untuk meninjau profil kalibrasi.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
