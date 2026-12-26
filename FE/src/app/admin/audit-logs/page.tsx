"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ShieldCheck } from "lucide-react";
import { KpiCard } from "@/components/portal/KpiCard";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { exportToCsv } from "@/lib/exportCsv";
import { formatDateTimeId } from "@/lib/format";
import {
  AUDIT_LOG_TYPES,
  getAuditTypeLabel,
  getSeverityBadgeClass,
  getSeverityLabel,
  type AuditLogType,
} from "@/lib/auditTypes";

type GlobalCategoryFilter = "ALL" | AuditLogType;

function buildAdminAuditFilename(): string {
  return `limetra-admin-audit-${Date.now()}.csv`;
}

interface AdminGlobalAuditEntry {
  id: string;
  timestamp: string;
  campaign: string;
  session: string;
  category: string;
  summary: string;
  severity: string;
  isolationNote: string;
}

export default function AdminAuditLogsPage() {
  const router = useRouter();
  const { searchQuery } = useAdminPortal();
  const [category, setCategory] = useState<GlobalCategoryFilter>("ALL");
  const [logs, setLogs] = useState<AdminGlobalAuditEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadLogs() {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch("/api/admin/audit-logs?limit=100");
        if (!active) return;

        if (res.status === 401) {
          handleUnauthorized(router);
          return;
        }

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setLogs([]);
          setError(
            typeof data?.error === "string" && data.error
              ? data.error
              : "Gagal memuat audit logs."
          );
          setLoading(false);
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const mapped: AdminGlobalAuditEntry[] = Array.isArray(data.logs)
          ? data.logs.map((log: Record<string, unknown>) => ({
              id: String(log.id ?? ""),
              timestamp: formatDateTimeId(typeof log.createdAt === "string" ? log.createdAt : ""),
              campaign: typeof log.campaignId === "string" && log.campaignId ? log.campaignId : "Tidak Ada",
              session: typeof log.creatorHandle === "string" && log.creatorHandle ? log.creatorHandle : "Sistem",
              category: String(log.type ?? ""),
              summary:
                (typeof log.detail === "string" && log.detail) ||
                (typeof log.actionTaken === "string" && log.actionTaken) ||
                "",
              severity: String(log.severity ?? "INFO"),
              isolationNote: "Isolasi ketat aktif",
            }))
          : [];
        setLogs(mapped);
        if (mapped.length > 0) setSelectedId(mapped[0].id);
        setLoading(false);
      } catch {
        if (!active) return;
        setLogs([]);
        setError("Tidak dapat terhubung ke server. Coba lagi.");
        setLoading(false);
      }
    }

    loadLogs();
    return () => {
      active = false;
    };
  }, [reloadKey, router]);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = logs.filter((row) => {
    if (category !== "ALL" && row.category !== category) return false;
    if (!normalized) return true;
    return (
      row.id.toLowerCase().includes(normalized) ||
      row.campaign.toLowerCase().includes(normalized) ||
      row.session.toLowerCase().includes(normalized) ||
      row.summary.toLowerCase().includes(normalized)
    );
  });

  const activeEntry = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  function handleExportCsv() {
    exportToCsv({
      filename: buildAdminAuditFilename(),
      headers: ["ID", "Waktu", "Kampanye", "Sesi", "Kategori", "Ringkasan", "Severity"],
      rows: filtered.map((r) => [
        r.id,
        r.timestamp,
        r.campaign,
        r.session,
        r.category,
        r.summary,
        r.severity,
      ]),
    });
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 text-slate-600">Memuat audit logs...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Audit Logs Lintas-Tenant
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Riwayat lengkap guardrail checks, eskalasi HITL, dan event sistem
            lintas kampanye.
          </p>
        </div>
        <div
          role="alert"
          className="rounded-[14px] bg-white border border-[#EAECEF] p-8 text-center space-y-3"
        >
          <p className="text-[15px] font-semibold text-[#111827]">
            Gagal memuat audit logs
          </p>
          <p className="text-[13px] text-[#526075]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Audit Logs Lintas-Tenant
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Riwayat lengkap guardrail checks, eskalasi HITL, dan event sistem
            lintas kampanye.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-white border border-[#EAECEF] text-[#111827] text-[13px] font-medium hover:bg-[#FAFAFC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={16} />
          <span>Ekspor CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="Total Log Tercatat"
          value={String(logs.length)}
          sublabel="Semua kategori"
          tone="violet"
        />
        <KpiCard
          label="Info"
          value={String(logs.filter((l) => l.severity === "INFO").length)}
          sublabel="Level rendah"
          tone="emerald"
        />
        <KpiCard
          label="Sedang"
          value={String(logs.filter((l) => l.severity === "MEDIUM").length)}
          sublabel="Perlu perhatian"
          tone="amber"
        />
        <KpiCard
          label="Tinggi"
          value={String(logs.filter((l) => l.severity === "HIGH").length)}
          sublabel="Masalah kritis"
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kategori audit log"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#EAECEF] px-4 py-1"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                ...AUDIT_LOG_TYPES.map((type) => ({
                  id: type,
                  label: getAuditTypeLabel(type),
                })),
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
                  className={`min-h-[44px] py-2 text-[12px] border-b-2 transition-colors whitespace-nowrap ${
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

          <div className="divide-y divide-[#F1F3F7] max-h-[600px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                {logs.length === 0
                  ? "Belum ada audit log yang tercatat."
                  : "Tidak ada log yang cocok dengan filter saat ini."}
              </div>
            ) : (
              filtered.map((entry) => {
                const isSelected = activeEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                      isSelected
                        ? "bg-[#FAF9FF] border-l-[3px] border-l-[#6D28D9]"
                        : "bg-white hover:bg-[#FAFAFC] border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono text-[#526075] tabular-nums">
                        {entry.timestamp}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${getSeverityBadgeClass(entry.severity)}`}
                      >
                        {getSeverityLabel(entry.severity)}
                      </span>
                    </div>
                    <p className="text-[13px] font-medium text-[#111827] mb-1">
                      {getAuditTypeLabel(entry.category)}
                    </p>
                    <p className="text-[12px] text-[#526075] line-clamp-2">
                      {entry.summary}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-[14px] bg-white border border-[#EAECEF] p-6">
          {activeEntry ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#F3F4F6]">
                    <ShieldCheck size={20} className="text-[#6D28D9]" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#111827]">
                      {getAuditTypeLabel(activeEntry.category)}
                    </h2>
                    <p className="text-[12px] text-[#526075] mt-0.5">
                      {activeEntry.timestamp}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${getSeverityBadgeClass(activeEntry.severity)}`}
                >
                  {getSeverityLabel(activeEntry.severity)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-[#F9FAFB]">
                <div>
                  <p className="text-[11px] font-medium text-[#526075] uppercase tracking-wider mb-1">
                    Kampanye
                  </p>
                  <p className="text-[13px] font-semibold text-[#111827]">
                    {activeEntry.campaign}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#526075] uppercase tracking-wider mb-1">
                    Sesi
                  </p>
                  <p className="text-[13px] font-semibold text-[#111827]">
                    {activeEntry.session}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[13px] font-medium text-[#111827] mb-2">
                  Ringkasan
                </p>
                <p className="text-[13px] text-[#374151] leading-relaxed">
                  {activeEntry.summary}
                </p>
              </div>

              <div>
                <p className="text-[13px] font-medium text-[#111827] mb-2">
                  Catatan Isolasi
                </p>
                <p className="text-[13px] text-[#374151] leading-relaxed">
                  {activeEntry.isolationNote}
                </p>
              </div>

              <div className="pt-4 border-t border-[#EAECEF]">
                <p className="text-[11px] font-medium text-[#526075] uppercase tracking-wider mb-1.5">
                  ID Log
                </p>
                <code className="block px-3 py-2 rounded-md bg-[#F9FAFB] text-[12px] font-mono text-[#111827] break-all">
                  {activeEntry.id}
                </code>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-[13px] text-[#526075]">
              Pilih log di sisi kiri untuk melihat detail lengkap.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
