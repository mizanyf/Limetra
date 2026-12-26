"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  formatIdr,
  type ContractPreviewData,
  type ContractStatus,
} from "@/lib/mock/types";
import { StatusPill } from "@/components/portal/StatusPill";
import { ContractPdfPreview } from "@/components/portal/ContractPdfPreview";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { formatApprovedAt } from "@/lib/format";

type ContractFilter = "ALL" | ContractStatus;

interface ApiContractItem {
  negotiationId: string;
  creatorHandle: string;
  agreedAmount: number;
  publicAvgEngagement?: number;
  tradeOffApplied?: string | null;
  approvedAt?: string | null;
  contractSource?: "AUTO" | "UPLOADED";
  customContractFilename?: string | null;
  contractPdfUrl?: string;
}

interface CampaignDetailResponse {
  campaign?: {
    title?: string;
    deliverables?: unknown;
    usageRightsDays?: number;
  };
}

function BrandContractsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedContractId = searchParams.get("contract") ?? "";
  const { searchQuery, campaignId } = useBrandPortal();
  const [filter, setFilter] = useState<ContractFilter>("ALL");
  const [contracts, setContracts] = useState<ContractPreviewData[]>([]);
  const [selectedId, setSelectedId] = useState<string>(requestedContractId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadContracts() {
      setLoading(true);
      setError("");
      try {
        const [campaignRes, contractsRes] = await Promise.all([
          apiFetch(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
            signal,
          }),
          apiFetch(
            `/api/campaigns/${encodeURIComponent(campaignId)}/contracts`,
            { signal }
          ),
        ]);

        if (signal.aborted) return;

        if (campaignRes.status === 401 || contractsRes.status === 401) {
          handleUnauthorized(router);
          return;
        }

        if (!campaignRes.ok || !contractsRes.ok) {
          setError("Tidak dapat terhubung ke server. Coba lagi.");
          setLoading(false);
          return;
        }

        const campaignData = (await campaignRes.json()) as CampaignDetailResponse;
        const contractsData = await contractsRes.json();
        if (signal.aborted) return;

        const campaign = campaignData.campaign;
        const campaignName =
          typeof campaign?.title === "string" && campaign.title.trim()
            ? campaign.title
            : "Kampanye";
        const deliverables = Array.isArray(campaign?.deliverables)
          ? campaign.deliverables.filter(
              (item): item is string =>
                typeof item === "string" && item.trim().length > 0
            )
          : [];
        const usageRightsDays =
          typeof campaign?.usageRightsDays === "number"
            ? campaign.usageRightsDays
            : undefined;

        const items: ApiContractItem[] = Array.isArray(contractsData?.contracts)
          ? contractsData.contracts
          : [];

        const mapped: ContractPreviewData[] = items.map((c) => {
          const agreedAmount = Number(c.agreedAmount) || 0;
          const publicAvgEngagement = Number(c.publicAvgEngagement) || 0;
          const projectedCpeIdr =
            publicAvgEngagement > 0
              ? Math.round(agreedAmount / publicAvgEngagement)
              : 0;
          const approvedAt = formatApprovedAt(c.approvedAt);
          return {
            id: c.negotiationId,
            fileName: `limetra-contract-${c.negotiationId}.pdf`,
            campaignName,
            creatorHandle: c.creatorHandle,
            sessionLabel: `Sesi ${c.creatorHandle}`,
            status: "AGREED",
            finalFeeIdr: agreedAmount,
            projectedCpeIdr,
            publicAvgEngagement,
            usageRightsDays,
            deliverables,
            tradeOffSummary: c.tradeOffApplied ? [c.tradeOffApplied] : [],
            approvedAt,
            contractSource: c.contractSource === "UPLOADED" ? "UPLOADED" : "AUTO",
            customContractFilename: c.customContractFilename ?? null,
            contractPdfUrl:
              typeof c.contractPdfUrl === "string" && c.contractPdfUrl
                ? c.contractPdfUrl
                : `/api/negotiations/${encodeURIComponent(c.negotiationId)}/contract/pdf`,
          };
        });

        setContracts(mapped);
        setSelectedId((prev) => {
          if (requestedContractId && mapped.some((c) => c.id === requestedContractId)) {
            return requestedContractId;
          }
          return mapped.some((c) => c.id === prev) ? prev : (mapped[0]?.id ?? "");
        });
        setLoading(false);
      } catch (err: unknown) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }
        setError("Tidak dapat terhubung ke server. Coba lagi.");
        setLoading(false);
      }
    }

    loadContracts();
    return () => controller.abort();
  }, [campaignId, reloadKey, requestedContractId, router]);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = contracts.filter((item) => {
    if (filter !== "ALL" && item.status !== filter) return false;
    if (!normalized) return true;
    return (
      item.sessionLabel.toLowerCase().includes(normalized) ||
      item.id.toLowerCase().includes(normalized) ||
      item.fileName.toLowerCase().includes(normalized)
    );
  });

  const activeContract =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12 text-slate-600">Memuat kontrak...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Kontrak PDF & Ringkasan Verifikasi
          </h1>
        </div>
        <div
          role="alert"
          className="rounded-[14px] border border-[#FECDD3] bg-[#FFF1F2] p-8 text-center space-y-3"
        >
          <p className="text-[15px] font-semibold text-[#111827]">
            Tidak dapat terhubung ke server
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
                {contracts.length === 0
                  ? "Belum ada kontrak yang disetujui untuk kampanye ini."
                  : "Tidak ada dokumen kontrak yang cocok dengan filter saat ini."}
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
                      {doc.id}, {formatIdr(doc.finalFeeIdr)}
                    </p>
                    <p className="text-[11.5px] text-[#526075] mt-1 tabular-nums">
                      Disetujui: {doc.approvedAt ?? "—"}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="lg:col-span-7">
          {activeContract ? (
            <ContractPdfPreview
              contract={activeContract}
              onContractUpdated={() => setReloadKey((k) => k + 1)}
            />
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

export default function BrandContractsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="text-center py-12 text-slate-600">
            Memuat kontrak...
          </div>
        </div>
      }
    >
      <BrandContractsContent />
    </Suspense>
  );
}
