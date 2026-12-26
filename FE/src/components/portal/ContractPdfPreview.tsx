"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Check, Copy, Download, FileUp, Lock, RotateCcw, ShieldCheck } from "lucide-react";
import {
  formatIdr,
  formatNumberId,
  type ContractPreviewData,
} from "@/lib/mock/types";
import { apiFetch } from "@/lib/api";
import { StatusPill } from "./StatusPill";

interface ContractPdfPreviewProps {
  contract: ContractPreviewData;
  compact?: boolean;
  onContractUpdated?: () => void;
}

function resolveFileName(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim());
    } catch {
      // ignore malformed encoding and fall back to plain filename
    }
  }
  const plain = header.match(/filename="?([^";]+)"?/i);
  const candidate = plain?.[1]?.trim();
  if (candidate) return candidate;
  return fallback;
}

export function ContractPdfPreview({
  contract,
  compact = false,
  onContractUpdated,
}: ContractPdfPreviewProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAgreed = contract.status === "AGREED";
  const isUploaded = contract.contractSource === "UPLOADED";

  async function handleUploadCustomPdf(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || uploading) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Berkas harus berformat PDF (.pdf).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Ukuran kontrak PDF maksimal 5 MB.");
      return;
    }

    setUploadError("");
    setUploadSuccess("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch(
        `/api/negotiations/${encodeURIComponent(contract.id)}/contract/upload`,
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(data.error || "Gagal mengunggah kontrak PDF kustom.");
        return;
      }
      setUploadSuccess("Kontrak PDF kustom berhasil diunggah.");
      onContractUpdated?.();
    } catch {
      setUploadError("Tidak dapat terhubung ke server.");
    } finally {
      setUploading(false);
    }
  }

  async function handleResetToAuto() {
    if (!isUploaded || uploading) return;
    setUploadError("");
    setUploadSuccess("");
    setUploading(true);
    try {
      const res = await apiFetch(
        `/api/negotiations/${encodeURIComponent(contract.id)}/contract/upload`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(data.error || "Gagal mengembalikan kontrak ke otomatis.");
        return;
      }
      setUploadSuccess("Dikembalikan ke kontrak otomatis Limetra.");
      onContractUpdated?.();
    } catch {
      setUploadError("Tidak dapat terhubung ke server.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    if (!isAgreed || downloading) return;
    setDownloadError("");
    setDownloading(true);
    try {
      const res = await apiFetch(contract.contractPdfUrl, {
        headers: { Accept: "application/pdf" },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDownloadError(
          typeof data?.error === "string" && data.error
            ? data.error
            : "Gagal mengunduh kontrak PDF."
        );
        return;
      }

      const blob = await res.blob();
      if (blob.size === 0) {
        setDownloadError("Berkas kontrak PDF kosong.");
        return;
      }

      const fileName = resolveFileName(
        res.headers.get("Content-Disposition"),
        contract.fileName
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2400);
    } catch {
      setDownloadError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyLink() {
    const currentPath = window.location.pathname;
    const campaignId = currentPath.match(/\/campaigns\/([^/]+)/)?.[1];
    if (!campaignId || campaignId === "demo" || campaignId === "new") return;
    const auditUrl = `${window.location.origin}/dashboard/campaigns/${campaignId}/contracts?contract=${encodeURIComponent(contract.id)}`;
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
            ID {contract.id} / Disetujui {contract.approvedAt ?? "—"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors"
          >
            {copied ? (
              <Check
                className="w-3.5 h-3.5 text-[#047857]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            ) : (
              <Copy
                className="w-3.5 h-3.5 text-[#6B7280]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
            <span>{copied ? "Link Disalin" : "Salin Link Kontrak"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!isAgreed || downloading}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
              isAgreed && !downloading
                ? "bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                : "bg-[#E2E8F0] text-[#64748B]"
            }`}
          >
            {isAgreed ? (
              <Download
                className="w-3.5 h-3.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            ) : (
              <Lock
                className="w-3.5 h-3.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
            <span>
              {downloading
                ? "Mengunduh PDF..."
                : downloaded
                  ? "Kontrak Diunduh"
                  : isAgreed
                    ? "Unduh Kontrak PDF"
                    : "Menunggu Disetujui"}
            </span>
          </button>
        </div>
      </div>

      {downloadError ? (
        <p
          role="alert"
          className="border-b border-[#FECDD3] bg-[#FFF1F2] px-4 py-2.5 text-[12.5px] text-[#BE123C]"
        >
          {downloadError}
        </p>
      ) : null}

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
                  Ringkasan Kontrak Final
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
                {contract.projectedCpeIdr > 0
                  ? `${formatIdr(contract.projectedCpeIdr)} / eng.`
                  : "—"}
              </p>
            </div>
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3">
              <p className="text-[11px] text-[#6B7280]">
                Avg Engagement Publik
              </p>
              <p className="text-[14px] font-bold text-[#111827] tabular-nums mt-0.5">
                {contract.publicAvgEngagement > 0
                  ? formatNumberId(contract.publicAvgEngagement)
                  : "—"}
              </p>
            </div>
            <div className="rounded-[10px] bg-[#F8FAFC] border border-[#EAECEF] p-3">
              <p className="text-[11px] text-[#6B7280]">Usage Rights</p>
              <p className="text-[14px] font-bold text-[#111827] tabular-nums mt-0.5">
                {typeof contract.usageRightsDays === "number"
                  ? `${contract.usageRightsDays} hari`
                  : "—"}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold text-[#111827] mb-2">
              Rincian Deliverable Kampanye
            </h4>
            {contract.deliverables.length > 0 ? (
              <ul className="divide-y divide-[#EAECEF] rounded-[10px] border border-[#EAECEF]">
                {contract.deliverables.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="px-3.5 py-2.5 text-[12px] font-medium text-[#111827]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-[10px] border border-[#EAECEF] px-3.5 py-2.5 text-[12px] text-[#6B7280]">
                Belum ada rincian deliverable yang tercatat pada kampanye ini.
              </p>
            )}
          </div>

          <div>
            <h4 className="text-[12px] font-semibold text-[#111827] mb-1.5">
              Benefit Non-Tunai
            </h4>
            {contract.tradeOffSummary.length > 0 ? (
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
            ) : (
              <p className="text-[12px] text-[#6B7280]">
                Tidak ada benefit non-tunai pada kesepakatan ini.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#111827]">
                Sumber Berkas Kontrak:{" "}
                <span className={isUploaded ? "text-[#6D28D9]" : "text-[#047857]"}>
                  {isUploaded
                    ? `Kontrak Kustom (${contract.customContractFilename || "PDF Unggahan"})`
                    : "Otomatis Limetra"}
                </span>
              </p>
              <p className="text-[11px] text-[#526075] mt-0.5">
                {isUploaded
                  ? "Kreator dan Brand akan mengunduh berkas PDF kustom yang Anda unggah."
                  : "Anda dapat mengganti dokumen ini dengan kontrak PDF resmi dari tim legal Brand."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={handleUploadCustomPdf}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#111827] hover:bg-[#F1F5F9] disabled:opacity-50 transition-colors"
              >
                <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploading ? "Mengunggah..." : isUploaded ? "Ganti Kontrak PDF" : "Unggah Kontrak Sendiri"}</span>
              </button>
              {isUploaded ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleResetToAuto}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pakai Otomatis</span>
                </button>
              ) : null}
            </div>
          </div>

          {uploadError ? (
            <p role="alert" className="text-[12px] font-medium text-[#BE123C]">
              {uploadError}
            </p>
          ) : null}
          {uploadSuccess ? (
            <p className="text-[12px] font-medium text-[#047857]">
              {uploadSuccess}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="w-4 h-4 text-[#047857] shrink-0 mt-0.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div>
                <p className="text-[12px] font-semibold text-[#047857]">
                  {isAgreed
                    ? "Kesepakatan Disetujui Manual (HITL)"
                    : "Menunggu Persetujuan Manual"}
                </p>
                <p className="text-[11px] text-[#065F46] tabular-nums">
                  {contract.approvedAt
                    ? `Disetujui pada ${contract.approvedAt}.`
                    : "Kontrak PDF hanya tersedia setelah Brand Manager menyetujui kesepakatan."}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#065F46] tabular-nums">
              ID: {contract.id}
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}
