"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Lock, ShieldCheck } from "lucide-react";
import {
  formatIdr,
  formatNumberId,
  type ContractDocumentData,
} from "@/lib/mock/types";
import { StatusPill } from "./StatusPill";

interface ContractPdfPreviewProps {
  contract: ContractDocumentData;
  compact?: boolean;
}

export function ContractPdfPreview({
  contract,
  compact = false,
}: ContractPdfPreviewProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const isAgreed = contract.status === "AGREED";

  function handleDownload() {
    if (!isAgreed) return;
    const summaryText = [
      "RINGKASAN KONTRAK & SERTIFIKAT AUDIT GUARDRAIL LIMETRA",
      "======================================================",
      `Kode Kontrak      : ${contract.contractCode}`,
      `Nama File         : ${contract.fileName}`,
      `Kampanye          : ${contract.campaignName}`,
      `Kreator           : ${contract.creatorHandle}`,
      `Status FSM        : ${contract.status}`,
      `Nominal Final     : ${formatIdr(contract.finalFeeIdr)}`,
      `Proyeksi CPE      : ${formatIdr(contract.projectedCpeIdr)} / eng.`,
      `Estimasi Views    : ${formatNumberId(contract.estimatedViews)}`,
      `Engagement Rate   : ${contract.engagementRate.toString().replace(".", ",")}%`,
      "",
      "Deliverables:",
      ...contract.deliverables.map(
        (item) => `- ${item.quantity} ${item.label} (${item.detail})`
      ),
      "",
      "Benefit Non-Tunai:",
      ...contract.tradeOffSummary.map((item) => `- ${item}`),
      "",
      `Status Sertifikat : ${contract.auditCertificateStatus}`,
      `Hash Verifikasi   : ${contract.auditHash}`,
      `Disahkan Oleh     : ${contract.approvedBy ?? "Menunggu Persetujuan Brand"}`,
      `Waktu Pengesahan  : ${contract.approvedAt ?? contract.updatedAt}`,
    ].join("\n");

    const blob = new Blob([summaryText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = contract.fileName.replace(/\.pdf$/i, ".txt");
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2400);
  }

  async function handleCopyLink() {
    // Derive campaign id from the current route only (never fall back to a placeholder id)
    const currentPath = window.location.pathname;
    const campaignId = currentPath.match(/\/campaigns\/([^/]+)/)?.[1];
    if (!campaignId || campaignId === "demo" || campaignId === "new") return;
    const auditUrl = `${window.location.origin}/dashboard/campaigns/${campaignId}/contracts?code=${contract.contractCode}`;
    try {
      await navigator.clipboard.writeText(auditUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col h-full rounded-[14px] border border-[#EAECEF] bg-[#F1F5F9] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-b border-[#EAECEF] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[#111827] truncate">
            {contract.fileName}
          </p>
          <p className="text-[11px] text-[#6B7280] tabular-nums">
            {contract.contractCode} / Diperbarui {contract.updatedAt}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#047857]" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6B7280]" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{copied ? "Link Disalin" : "Salin Link Audit"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!isAgreed}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
              isAgreed
                ? "bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                : "bg-[#E2E8F0] text-[#64748B]"
            }`}
          >
            {isAgreed ? (
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>
              {downloaded
                ? "Ringkasan Diunduh"
                : isAgreed
                  ? "Unduh Kontrak PDF"
                  : "Menunggu Disetujui"}
            </span>
          </button>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto ${compact ? "p-4" : "p-5"}`}>
        <article className="mx-auto max-w-[640px] rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-[#EAECEF] pb-4">
            <div className="flex items-center gap-2.5">
              <Image
                src="/LogoLimetra.svg"
                alt="Limetra"
                width={23}
                height={28}
                unoptimized
                className="h-7 w-auto object-contain shrink-0"
              />
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#6D28D9] uppercase">
                  Ringkasan Kontrak & Sertifikat Audit Guardrail
                </p>
                <h3 className="text-[15px] font-bold text-[#111827] mt-0.5">
                  {contract.campaignName} ({contract.creatorHandle})
                </h3>
              </div>
            </div>
            <StatusPill status={contract.status} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3">
              <p className="text-[11px] text-[#6B7280]">Nominal Final</p>
              <p className="text-[14px] font-bold text-[#111827] tabular-nums mt-0.5">
                {formatIdr(contract.finalFeeIdr)}
              </p>
            </div>
            <div className="rounded-[10px] bg-[#ECFDF5] p-3">
              <p className="text-[11px] text-[#047857]">Proyeksi CPE</p>
              <p className="text-[14px] font-bold text-[#047857] tabular-nums mt-0.5">
                {formatIdr(contract.projectedCpeIdr)} / eng.
              </p>
            </div>
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3">
              <p className="text-[11px] text-[#6B7280]">Estimasi Views</p>
              <p className="text-[14px] font-bold text-[#111827] tabular-nums mt-0.5">
                {formatNumberId(contract.estimatedViews)}
              </p>
            </div>
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3">
              <p className="text-[11px] text-[#6B7280]">Engagement Rate</p>
              <p className="text-[14px] font-bold text-[#111827] tabular-nums mt-0.5">
                {contract.engagementRate.toString().replace(".", ",")}%
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold text-[#111827] mb-2">
              Rincian Deliverable Disepakati
            </h4>
            <div className="divide-y divide-[#EAECEF] rounded-[10px] border border-[#EAECEF]">
              {contract.deliverables.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[12px]"
                >
                  <div>
                    <p className="font-medium text-[#111827]">{item.label}</p>
                    <p className="text-[#6B7280] text-[11px]">{item.detail}</p>
                  </div>
                  <span className="font-semibold text-[#111827] tabular-nums shrink-0">
                    {item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold text-[#111827] mb-1.5">
              Benefit Non-Tunai
            </h4>
            <ul className="space-y-1 text-[12px] text-[#374151]">
              {contract.tradeOffSummary.map((line) => (
                <li
                  key={line}
                  className="rounded-[8px] bg-[#F5F3FF] px-3 py-2 text-[#4C1D95] font-medium"
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="w-4 h-4 text-[#047857] shrink-0 mt-0.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div>
                <p className="text-[12px] font-semibold text-[#047857]">
                  Sertifikat Guardrail: {contract.auditCertificateStatus}
                </p>
                <p className="text-[11px] text-[#065F46] tabular-nums">
                  {contract.approvedBy
                    ? `Disahkan manual oleh ${contract.approvedBy} pada ${contract.approvedAt}`
                    : "Menunggu persetujuan manual Brand Manager untuk menyelesaikan kesepakatan."}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#065F46] tabular-nums">
              {contract.auditHash}
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}
