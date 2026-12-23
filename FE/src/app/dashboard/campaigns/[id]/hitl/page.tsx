"use client";

import { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { formatIdr, formatNumberId } from "@/lib/mock/types";
import { StatusPill } from "@/components/portal/StatusPill";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

type QueueFilter = "PENDING_APPROVAL" | "ESCALATED" | "AGREED";

export default function BrandHitlQueuePage() {
  const {
    hitlQueue,
    searchQuery,
    approveHitlDeal,
    requestHitlRevision,
    takeoverHitlSession,
  } = useBrandPortal();

  const [filter, setFilter] = useState<QueueFilter>("PENDING_APPROVAL");
  const [selectedId, setSelectedId] = useState<string>(hitlQueue[0]?.id ?? "");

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Antrean Otorisasi HITL
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          AI tidak dapat mengunci status AGREED secara otomatis. Tinjau setiap
          kesepakatan sebelum menerbitkan kontrak PDF.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Daftar antrean HITL"
          className="lg:col-span-5 xl:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden"
        >
          <div
            role="tablist"
            aria-label="Filter status antrean HITL"
            className="flex items-center gap-4 border-b border-[#EAECEF] px-4"
          >
            {(
              [
                {
                  id: "PENDING_APPROVAL",
                  label: `Otorisasi (${counts.PENDING_APPROVAL})`,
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
                  onClick={() => setFilter(tab.id)}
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
                    onClick={() => setSelectedId(item.id)}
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
                          item.projectedCpeIdr <= 500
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
          aria-label="Panel keputusan otorisasi"
          className="lg:col-span-7 xl:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5"
        >
          {!activeItem ? (
            <div className="py-16 text-center text-[13px] text-[#526075]">
              Pilih salah satu sesi di daftar sebelah kiri untuk meninjau
              rincian otorisasi HITL.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F3F7] pb-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#111827]">
                    {activeItem.sessionName}
                  </h2>
                  <p className="text-[12px] text-[#526075] mt-0.5">
                    Campaign Aktif, verifikasi 3 lapis guardrail
                  </p>
                </div>
                <StatusPill status={activeItem.status} />
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-4 border-b border-[#F1F3F7] text-[12.5px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#047857]">
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Pre-LLM Clean</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    activeItem.ceilingSafe ? "text-[#047857]" : "text-[#BE123C]"
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {activeItem.ceilingSafe
                      ? "Plafon Rahasia Aman"
                      : "Melewati Plafon Internal"}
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
                      activeItem.projectedCpeIdr <= 500
                        ? "text-[#047857]"
                        : "text-[#BE123C]"
                    }`}
                  >
                    {formatIdr(activeItem.projectedCpeIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#526075]">Views / ER</dt>
                  <dd className="text-[15px] font-semibold text-[#111827] tabular-nums mt-1">
                    {formatNumberId(activeItem.estimatedViews)} /{" "}
                    {activeItem.engagementRate.toString().replace(".", ",")}%
                  </dd>
                </div>
              </dl>

              <div className="space-y-3 pb-4 border-b border-[#F1F3F7]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[#111827]">
                    Trade-Off Non-Tunai dan Cuplikan Percakapan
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
                <button
                  type="button"
                  disabled={activeItem.status === "AGREED" || activeItem.status === "ESCALATED"}
                  onClick={() => takeoverHitlSession(activeItem.id)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] px-3 text-[12.5px] font-semibold text-[#475569] hover:text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-45 transition-colors"
                >
                  <UserCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Takeover Manual</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={activeItem.status === "AGREED"}
                    onClick={() => requestHitlRevision(activeItem.id)}
                    className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[12.5px] font-semibold text-[#374151] hover:bg-[#F8FAFC] disabled:opacity-45 transition-colors"
                  >
                    Minta Revisi
                  </button>
                  <button
                    type="button"
                    disabled={activeItem.status === "AGREED"}
                    onClick={() => approveHitlDeal(activeItem.id)}
                    className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6] disabled:bg-[#CBD5E1] disabled:text-[#475569] transition-colors"
                  >
                    {activeItem.status === "AGREED"
                      ? "Sudah Disahkan (AGREED)"
                      : "Setujui Deal & Terbitkan Kontrak"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
