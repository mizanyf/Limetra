"use client";

import { useMemo, useState } from "react";
import { BRAND_CONTRACTS } from "@/lib/mock/brand.mock";
import { formatIdr, type ContractStatus } from "@/lib/mock/types";
import { StatusPill } from "@/components/portal/StatusPill";
import { ContractPdfPreview } from "@/components/portal/ContractPdfPreview";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

type ContractFilter = "ALL" | ContractStatus;

export default function BrandContractsPage() {
  const { searchQuery, sessions } = useBrandPortal();
  const [filter, setFilter] = useState<ContractFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string>(BRAND_CONTRACTS[0].id);

  // Sinkronkan status kontrak dengan perubahan otorisasi HITL / Takeover di state sesi
  const syncedContracts = useMemo(() => {
    return BRAND_CONTRACTS.map((doc) => {
      const liveSession = sessions.find((s) => s.sessionName === doc.sessionLabel);
      if (!liveSession) return doc;
      return {
        ...doc,
        status: liveSession.status,
        auditCertificateStatus:
          liveSession.status === "AGREED"
            ? ("Terverifikasi" as const)
            : liveSession.status === "PENDING_APPROVAL"
              ? ("Menunggu Persetujuan" as const)
              : ("Terkunci" as const),
      };
    });
  }, [sessions]);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = syncedContracts.filter((item) => {
    if (filter !== "ALL" && item.status !== filter) return false;
    if (!normalized) return true;
    return (
      item.sessionLabel.toLowerCase().includes(normalized) ||
      item.contractCode.toLowerCase().includes(normalized) ||
      item.fileName.toLowerCase().includes(normalized)
    );
  });

  const activeContract =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Kontrak PDF & Ringkasan Verifikasi
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Kumpulan kontrak kampanye beserta ringkasan pemeriksaan batas anggaran
          untuk setiap negosiasi.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden">
          <div
            role="tablist"
            aria-label="Filter status kontrak"
            className="flex flex-wrap items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "AGREED", label: "Siap Unduh" },
                { id: "PENDING_APPROVAL", label: "Menunggu Persetujuan" },
                { id: "NEGOTIATING", label: "Terkunci" },
              ] as { id: ContractFilter; label: string }[]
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

          <div className="divide-y divide-[#F1F3F7]">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                Tidak ada dokumen kontrak yang cocok dengan filter saat ini.
              </div>
            ) : (
              filtered.map((doc) => {
                const isSelected = activeContract?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedId(doc.id)}
                    className={`w-full text-left px-4 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                      isSelected
                        ? "bg-[#FAF9FF] border-l-[3px] border-l-[#6D28D9]"
                        : "bg-white hover:bg-[#FAFAFC] border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#111827]">
                        {doc.sessionLabel}
                      </span>
                      <StatusPill status={doc.status} />
                    </div>
                    <p className="text-[12.5px] text-[#374151] mt-1.5 tabular-nums">
                      {doc.contractCode}, {formatIdr(doc.finalFeeIdr)}
                    </p>
                    <p className="text-[11.5px] text-[#526075] mt-1 tabular-nums">
                      Sertifikat: {doc.auditCertificateStatus} ({doc.updatedAt})
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="lg:col-span-7">
          {activeContract ? (
            <ContractPdfPreview contract={activeContract} />
          ) : (
            <div className="rounded-[14px] bg-white border border-[#EAECEF] p-12 text-center text-[13px] text-[#526075]">
              Pilih dokumen kontrak di sisi kiri untuk menampilkan pratinjau.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
