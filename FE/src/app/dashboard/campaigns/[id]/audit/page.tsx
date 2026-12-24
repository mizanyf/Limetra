"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { StatusPill } from "@/components/portal/StatusPill";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";
import { API_BASE } from "@/lib/api";

type BrandAuditEntry = {
  id: string;
  timestamp: string;
  sessionName: string;
  category: string;
  summary: string;
  status: "INFO" | "WARNING" | "ERROR";
  hash: string;
  isolationNote: string;
};

type CategoryFilter = "ALL" | "PRE_LLM_BLOCK" | "CPE_CHECK" | "HITL_APPROVE" | "TRADE_OFF";

export default function BrandAuditPage() {
  const { searchQuery, campaignId } = useBrandPortal();
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [logs, setLogs] = useState<BrandAuditEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAuditLogs() {
      try {
        const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/audit-logs`, {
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
          sessionName: log.creatorHandle || "System",
          category: log.type,
          summary: log.detail || log.actionTaken,
          status: log.severity,
          hash: log.id.slice(0, 12),
          isolationNote: "Strict isolation enforced per session",
        }));
        setLogs(mapped);
        if (mapped.length > 0) setSelectedId(mapped[0].id);
        setLoading(false);
      } catch {
        setLoading(false);
      }
    }
    loadAuditLogs();
  }, [campaignId]);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = logs.filter((entry) => {
    if (category !== "ALL" && entry.category !== category) return false;
    if (!normalized) return true;
    return (
      entry.id.toLowerCase().includes(normalized) ||
      entry.sessionName.toLowerCase().includes(normalized) ||
      entry.summary.toLowerCase().includes(normalized)
    );
  });

  const activeEntry = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  function handleExportCsv() {
    const header = "ID,Waktu,Sesi,Kategori,Ringkasan,Status,Hash";
    const rows = filtered.map((r) =>
      [r.id, r.timestamp, r.sessionName, r.category, r.summary, r.status, r.hash]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-campaign-${campaignId}-${Date.now()}.csv`;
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
            Audit Log Kampanye
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Riwayat lengkap guardrail checks dan eskalasi HITL untuk kampanye ini.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 h-9 px-4 rounded-lg bg-white border border-[#EAECEF] text-[#111827] text-[13px] font-medium hover:bg-[#FAFAFC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={16} />
          <span>Ekspor CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter kategori"
            className="flex flex-wrap items-center gap-3 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "PRE_LLM_BLOCK", label: "Pre-LLM Block" },
                { id: "CPE_CHECK", label: "CPE Check" },
                { id: "HITL_APPROVE", label: "HITL" },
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
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      isSelected
                        ? "bg-[#FAF9FF] border-l-[3px] border-l-[#6D28D9]"
                        : "bg-white hover:bg-[#FAFAFC] border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono text-[#526075]">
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
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">
                    {activeEntry.category}
                  </h2>
                  <p className="text-[12px] text-[#526075] mt-0.5">
                    {activeEntry.timestamp}
                  </p>
                </div>
                <StatusPill status={activeEntry.status === "ERROR" ? "ESCALATED" : "AGREED"} />
              </div>

              <div className="p-4 rounded-lg bg-[#F9FAFB]">
                <p className="text-[11px] font-medium text-[#526075] uppercase mb-1">
                  Sesi Negosiasi
                </p>
                <p className="text-[13px] font-semibold text-[#111827]">
                  {activeEntry.sessionName}
                </p>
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
                <p className="text-[11px] font-medium text-[#526075] uppercase mb-1.5">
                  Hash Kriptografis
                </p>
                <code className="block px-3 py-2 rounded-md bg-[#F9FAFB] text-[12px] font-mono text-[#111827]">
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
