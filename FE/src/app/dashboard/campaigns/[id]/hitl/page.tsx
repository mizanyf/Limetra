"use client";

import { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { formatIdr, formatNumberId } from "@/lib/format";
import { StatusPill } from "@/components/portal/StatusPill";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

type QueueFilter = "PENDING_APPROVAL" | "ESCALATED" | "AGREED";
type QueueAction = "approve" | "revision" | "reject" | "takeover" | "resumeAi";

export default function BrandHitlQueuePage() {
  const {
    hitlQueue,
    searchQuery,
    targetMaxCpeIdr,
    approveHitlDeal,
    requestHitlRevision,
    rejectHitlDeal,
    takeoverHitlSession,
    resumeAiSession,
  } = useBrandPortal();
  const cpeThreshold = targetMaxCpeIdr > 0 ? targetMaxCpeIdr : 500;

  const [filter, setFilter] = useState<QueueFilter>("PENDING_APPROVAL");
  const [selectedId, setSelectedId] = useState<string>(hitlQueue[0]?.id ?? "");
  const [actionError, setActionError] = useState<string>("");
  const [reasonInput, setReasonInput] = useState<string>("");
  const [pendingAction, setPendingAction] = useState<QueueAction | null>(null);
  const [confirmAction, setConfirmAction] = useState<QueueAction | null>(null);

  const counts = {
    PENDING_APPROVAL: hitlQueue.filter((i) => i.status === "PENDING_APPROVAL")
      .length,
    ESCALATED: hitlQueue.filter((i) => i.status === "ESCALATED").length,
    AGREED: hitlQueue.filter((i) => i.status === "AGREED").length,
  };

  const normalized = searchQuery.trim().toLowerCase();
  const filteredItems = hitlQueue.filter((item) => {
    if (item.status !== filter) return false;
    if (!normalized) return true;
    return (
      item.sessionName.toLowerCase().includes(normalized) ||
      item.tradeOffAgreed.toLowerCase().includes(normalized)
    );
  });

  const activeItem =
    filteredItems.find((item) => item.id === selectedId) ??
    filteredItems[0] ??
    null;

  const canDecide =
    activeItem?.status === "PENDING_APPROVAL" ||
    activeItem?.status === "ESCALATED";

  function openConfirmAction(action: QueueAction) {
    if (!activeItem || pendingAction) return;
    if (action === "takeover" && activeItem.status !== "PENDING_APPROVAL") return;
    if (action === "resumeAi" && activeItem.status !== "ESCALATED") return;
    if (
      (action === "approve" || action === "revision" || action === "reject") &&
      !canDecide
    ) {
      return;
    }
    setActionError("");
    setReasonInput("");
    setConfirmAction(action);
  }

  function closeConfirmAction() {
    if (pendingAction) return;
    setConfirmAction(null);
    setActionError("");
    setReasonInput("");
  }

  async function handleConfirmAction() {
    if (!activeItem || !confirmAction || pendingAction) {
      return;
    }
    const action = confirmAction;
    if (
      (action === "revision" || action === "reject") &&
      !reasonInput.trim()
    ) {
      setActionError("Mohon tulis alasan terlebih dahulu agar kreator mendapat kejelasan.");
      return;
    }
    setActionError("");
    setPendingAction(action);
    const result =
      action === "approve"
        ? await approveHitlDeal(activeItem.id)
        : action === "revision"
          ? await requestHitlRevision(activeItem.id, reasonInput.trim())
          : action === "reject"
            ? await rejectHitlDeal(activeItem.id, reasonInput.trim())
            : action === "resumeAi"
              ? await resumeAiSession(activeItem.id)
              : await takeoverHitlSession(activeItem.id);
    setPendingAction(null);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setConfirmAction(null);
    setReasonInput("");
  }

  const selectedConfirm =
    confirmAction && activeItem
      ? {
          title:
            confirmAction === "approve"
              ? "Setujui Deal & Terbitkan Kontrak?"
              : confirmAction === "revision"
                ? "Minta Revisi Penawaran?"
                : confirmAction === "reject"
                  ? "Tolak Penawaran Permanen?"
                  : confirmAction === "resumeAi"
                    ? "Kembalikan Negosiasi ke AI?"
                    : "Ambil Alih Chat?",
          description:
            confirmAction === "approve"
              ? `Anda akan menyetujui kesepakatan dengan ${activeItem.sessionName} pada nilai ${formatIdr(activeItem.finalOfferIdr)} dan menerbitkan kontrak PDF final. Status negosiasi akan berubah menjadi AGREED.`
              : confirmAction === "revision"
                ? `Negosiasi dengan ${activeItem.sessionName} akan dibuka kembali ke status NEGOTIATING dan alasan revisi Anda akan ditampilkan di chat kreator.`
                : confirmAction === "reject"
                  ? `Negosiasi dengan ${activeItem.sessionName} akan ditutup permanen sebagai DITOLAK dan alasan Anda akan dikirim ke chat kreator.`
                  : confirmAction === "resumeAi"
                    ? `Kendali manual dijeda dan AI Negosiator akan melanjutkan negosiasi otomatis dengan ${activeItem.sessionName}.`
                    : `Balasan otomatis AI akan dijeda dan Anda akan mengambil kendali manual atas percakapan dengan ${activeItem.sessionName}.`,
          confirmLabel:
            confirmAction === "approve"
              ? "Ya, Setujui & Terbitkan"
              : confirmAction === "revision"
                ? "Ya, Minta Revisi"
                : confirmAction === "reject"
                  ? "Ya, Tolak Permanen"
                  : confirmAction === "resumeAi"
                    ? "Ya, Kembalikan ke AI"
                    : "Ya, Ambil Alih",
          tone:
            confirmAction === "approve" || confirmAction === "resumeAi"
              ? ("primary" as const)
              : confirmAction === "reject"
                ? ("danger" as const)
                : ("warning" as const),
        }
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Antrean Persetujuan
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          AI tidak bisa menyetujui kesepakatan secara otomatis. Tab{" "}
          <strong className="text-[#111827]">Menunggu</strong> berisi penawaran siap diputuskan,{" "}
          <strong className="text-[#111827]">Eskalasi</strong> untuk sesi yang diambil alih manual, dan{" "}
          <strong className="text-[#111827]">Disetujui</strong> untuk kontrak final.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Daftar antrean persetujuan"
          className="lg:col-span-5 xl:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden"
        >
          <div
            role="tablist"
            aria-label="Filter status antrean persetujuan"
            className="flex items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                {
                  id: "PENDING_APPROVAL",
                  label: `Menunggu (${counts.PENDING_APPROVAL})`,
                },
                { id: "ESCALATED", label: `Eskalasi (${counts.ESCALATED})` },
                { id: "AGREED", label: `Disetujui (${counts.AGREED})` },
              ] as { id: QueueFilter; label: string }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(tab.id);
                    setActionError("");
                  }}
                  className={`min-h-[44px] py-3 text-[12px] border-b-2 tabular-nums transition-colors whitespace-nowrap ${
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
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                Tidak ada sesi pada kategori ini.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = activeItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setActionError("");
                    }}
                    className={`w-full text-left px-4 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6D28D9] ${
                      isSelected
                        ? "bg-[#FAF9FF] border-l-[3px] border-l-[#6D28D9]"
                        : "bg-white hover:bg-[#FAFAFC] border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#111827]">
                        {item.sessionName}
                      </span>
                      <StatusPill status={item.status} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[12.5px] tabular-nums">
                      <span className="font-semibold text-[#111827]">
                        {formatIdr(item.finalOfferIdr)}
                      </span>
                      <span
                        className={
                          item.projectedCpeIdr <= cpeThreshold
                            ? "font-semibold text-[#047857]"
                            : "font-semibold text-[#BE123C]"
                        }
                      >
                        CPE {formatIdr(item.projectedCpeIdr)}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#526075] truncate">
                      {item.tradeOffAgreed}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section
          aria-label="Panel keputusan persetujuan"
          className="lg:col-span-7 xl:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5"
        >
          {!activeItem ? (
            <div className="py-16 text-center text-[13px] text-[#526075]">
              Pilih salah satu sesi di daftar sebelah kiri untuk meninjau
              rincian persetujuan.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F3F7] pb-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#111827]">
                    {activeItem.sessionName}
                  </h2>
                  <p className="text-[12px] text-[#526075] mt-0.5">
                    Kampanye Aktif, 3 pemeriksaan keamanan
                  </p>
                </div>
                <StatusPill status={activeItem.status} />
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-4 border-b border-[#F1F3F7] text-[12.5px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#047857]">
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Pesan Aman</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    activeItem.ceilingSafe ? "text-[#047857]" : "text-[#BE123C]"
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {activeItem.ceilingSafe
                      ? "Dalam Batas Anggaran"
                      : "Melewati Batas Anggaran"}
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    activeItem.cpeValid ? "text-[#047857]" : "text-[#BE123C]"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {activeItem.cpeValid
                      ? "CPE Tervalidasi"
                      : "CPE Melewati Target"}
                  </span>
                </span>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 pb-5 border-b border-[#F1F3F7]">
                <div>
                  <dt className="text-[12px] text-[#526075]">Penawaran Awal</dt>
                  <dd className="text-[16px] font-semibold text-[#111827] tabular-nums mt-1">
                    {formatIdr(activeItem.initialOfferIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#5B21B6] font-medium">Tawaran Final</dt>
                  <dd className="text-[16px] font-bold text-[#111827] tabular-nums mt-1">
                    {formatIdr(activeItem.finalOfferIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#526075]">Proyeksi CPE</dt>
                  <dd
                    className={`text-[16px] font-semibold tabular-nums mt-1 ${
                      activeItem.projectedCpeIdr <= cpeThreshold
                        ? "text-[#047857]"
                        : "text-[#BE123C]"
                    }`}
                  >
                    {formatIdr(activeItem.projectedCpeIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#526075]">
                    Avg Engagement Publik
                  </dt>
                  <dd className="text-[15px] font-semibold text-[#111827] tabular-nums mt-1">
                    {activeItem.estimatedViews > 0
                      ? formatNumberId(activeItem.estimatedViews)
                      : "—"}
                    {activeItem.engagementRate !== null
                      ? ` / ER ${activeItem.engagementRate.toString().replace(".", ",")}%`
                      : ""}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3 pb-4 border-b border-[#F1F3F7]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[#111827]">
                    Benefit Non-Tunai dan Cuplikan Chat
                  </h3>
                  <span className="text-[12px] font-semibold text-[#5B21B6]">
                    {activeItem.tradeOffAgreed}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {activeItem.recentExcerpts.map((msg, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-4 text-[13px] leading-relaxed"
                    >
                      <p className="text-[#374151]">
                        <span className="font-semibold text-[#111827]">
                          {msg.sender === "kreator" ? "@kreator" : "Limetra AI"}:
                        </span>{" "}
                        {msg.text}
                      </p>
                      <span className="text-[11.5px] text-[#526075] tabular-nums shrink-0 pt-0.5">
                        {msg.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {activeItem.status === "ESCALATED" ? (
                  <button
                    type="button"
                    disabled={pendingAction !== null}
                    onClick={() => openConfirmAction("resumeAi")}
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] border border-[#DDD6FE] bg-[#F5F3FF] px-3 text-[12.5px] font-semibold text-[#6D28D9] hover:bg-[#EDE9FE] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <UserCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Kembalikan ke AI</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      activeItem.status !== "PENDING_APPROVAL" || pendingAction !== null
                    }
                    onClick={() => openConfirmAction("takeover")}
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] px-3 text-[12.5px] font-semibold text-[#475569] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <UserCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Ambil Alih Chat</span>
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={!canDecide || pendingAction !== null}
                    onClick={() => openConfirmAction("reject")}
                    className="min-h-[40px] rounded-[10px] border border-[#FECDD3] bg-white px-3.5 text-[12.5px] font-semibold text-[#BE123C] hover:bg-[#FFF1F2] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    Tolak Permanen
                  </button>
                  <button
                    type="button"
                    disabled={!canDecide || pendingAction !== null}
                    onClick={() => openConfirmAction("revision")}
                    className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[12.5px] font-semibold text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    Minta Revisi
                  </button>
                  <button
                    type="button"
                    disabled={!canDecide || pendingAction !== null}
                    onClick={() => openConfirmAction("approve")}
                    className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6] disabled:bg-[#CBD5E1] disabled:text-[#475569] disabled:cursor-not-allowed transition-colors"
                  >
                    {activeItem.status === "AGREED"
                      ? "Sudah Disetujui"
                      : canDecide
                        ? "Setujui Deal & Terbitkan Kontrak"
                        : "Tidak Tersedia untuk Status Ini"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {selectedConfirm ? (
        <ConfirmDialog
          open
          title={selectedConfirm.title}
          description={selectedConfirm.description}
          confirmLabel={selectedConfirm.confirmLabel}
          loadingLabel="Memproses..."
          tone={selectedConfirm.tone}
          loading={pendingAction !== null}
          error={actionError}
          onConfirm={handleConfirmAction}
          onClose={closeConfirmAction}
        >
          {confirmAction === "revision" || confirmAction === "reject" ? (
            <div className="space-y-1.5">
              <label
                htmlFor="hitl-reason-input"
                className="block text-xs font-semibold text-[#334155]"
              >
                {confirmAction === "revision"
                  ? "Catatan Revisi untuk Kreator"
                  : "Alasan Penolakan untuk Kreator"}
              </label>
              <textarea
                id="hitl-reason-input"
                rows={3}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder={
                  confirmAction === "revision"
                    ? "Contoh: Mohon sesuaikan rate menjadi Rp10.000.000 atau tambahkan 1 Story."
                    : "Contoh: Anggaran kampanye sudah melebihi batas maksimal."
                }
                disabled={pendingAction !== null}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
              />
            </div>
          ) : null}
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
