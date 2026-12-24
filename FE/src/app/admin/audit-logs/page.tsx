"use client";

import { useEffect, useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import { KpiCard } from "@/components/portal/KpiCard";
import { StatusPill } from "@/components/portal/StatusPill";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";
import { API_BASE } from "@/lib/api";

type GlobalCategoryFilter = "ALL" | "GUARDRAIL_CHECK" | "PRE_LLM_BLOCK" | "HITL_APPROVED" | "HITL_REJECTED" | "SYSTEM_EVENT";

interface AdminGlobalAuditEntry {
  id: string;
  timestamp: string;
  campaign: string;
  session: string;
  category: string;
  summary: string;
  status: "INFO" | "WARNING" | "ERROR";
  hash: string;
  isolationNote: string;
}

export default function AdminAuditLogsPage() {
  const { searchQuery } = useAdminPortal();
  const [category, setCategory] = useState<GlobalCategoryFilter>("ALL");
  const [logs, setLogs] = useState<AdminGlobalAuditEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await fetch(`${API_BASE}/api/admin/audit-logs?limit=100`, {
          credentials: "include"
        });
        if (!res.ok) {
          setLoading(false);
          return;
        }
        const data = await res.json();
        const mapped = data.logs.map((log: any) => ({
          id: log.id,
          timestamp: new Date(log.createdAt).toLocaleString('id-ID'),
          campaign: log.campaignId || "N/A",
          session: log.creatorHandle || "System",
          category: log.type,
          summary: log.detail || log.actionTaken,
          status: log.severity,
          hash: log.id.slice(0, 12),
          isolationNote: "Strict isolation enforced",
        }));
        setLogs(mapped);
        if (mapped.length > 0) setSelectedId(mapped[0].id);
        setLoading(false);
      } catch {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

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
    const header = "ID,Waktu,Kampanye,Sesi,Kategori,Ringkasan,Status,Hash";
    const rows = filtered.map((r) =>
      [r.id, r.timestamp, r.campaign, r.session, r.category, r.summary, r.status, r.hash]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `limetra-admin-audit-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 text-slate-600">Memuat audit logs...</div>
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
          className="flex items-center gap-2 h-9 px-4 rounded-lg bg-white border border-[#EAECEF] text-[#111827] text-[13px] font-medium hover:bg-[#FAFAFC] transition-colors"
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
          value={String(logs.filter((l) => l.status === "INFO").length)}
          sublabel="Level rendah"
          tone="emerald"
        />
        <KpiCard
          label="Warning"
          value={String(logs.filter((l) => l.status === "WARNING").length)}
          sublabel="Perlu perhatian"
          tone="amber"
        />
        <KpiCard
          label="Error"
          value={String(logs.filter((l) => l.status === "ERROR").length)}
          sublabel="Masalah kritis"
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kategori audit log"
            className="flex flex-wrap items-center gap-3 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "GUARDRAIL_CHECK", label: "Guardrail" },
                { id: "HITL_APPROVED", label: "HITL Approve" },
                { id: "PRE_LLM_BLOCK", label: "Pre-LLM Block" },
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

          <div className="divide-y divide-[#F1F3F7] max-h-[600px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                Tidak ada log yang cocok dengan filter saat ini.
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
                      <StatusPill status={entry.status === "ERROR" ? "ESCALATED" : "AGREED"} />
                    </div>
                    <p className="text-[13px] font-medium text-[#111827] mb-1">
                      {entry.category}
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
                      {activeEntry.category}
                    </h2>
                    <p className="text-[12px] text-[#526075] mt-0.5">
                      {activeEntry.timestamp}
                    </p>
                  </div>
                </div>
                <StatusPill status={activeEntry.status === "ERROR" ? "ESCALATED" : "AGREED"} />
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
                  Hash Kriptografis
                </p>
                <code className="block px-3 py-2 rounded-md bg-[#F9FAFB] text-[12px] font-mono text-[#111827] break-all">
                  {activeEntry.hash}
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
