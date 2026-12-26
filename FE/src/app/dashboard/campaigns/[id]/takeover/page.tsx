"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Send, UserCheck } from "lucide-react";
import { formatIdr, type ContractStatus } from "@/lib/mock/types";
import { StatusPill } from "@/components/portal/StatusPill";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { formatWibTime } from "@/lib/format";
import { getContractStatusLabel } from "@/lib/statusLabels";

interface TakeoverMessage {
  id: string;
  sender: "kreator" | "ai" | "brand";
  text: string;
  time: string;
}

interface ApiMessage {
  id: string;
  sender?: string;
  body?: string;
  createdAt?: string;
}

function mapSender(sender: unknown): TakeoverMessage["sender"] {
  if (sender === "creator" || sender === "kreator") return "kreator";
  if (sender === "brand") return "brand";
  return "ai";
}

function mapMessage(raw: ApiMessage): TakeoverMessage {
  return {
    id: String(raw.id ?? `msg-${Math.random().toString(36).slice(2)}`),
    sender: mapSender(raw.sender),
    text: String(raw.body ?? ""),
    time: formatWibTime(raw.createdAt ?? ""),
  };
}

function isTakeoverAllowed(status: ContractStatus): boolean {
  return status === "NEGOTIATING" || status === "PENDING_APPROVAL";
}

export default function BrandTakeoverPage() {
  const router = useRouter();
  const {
    searchQuery,
    sessions,
    takeoverSessionById,
    approveHitlDeal,
    rejectHitlDeal,
    resumeAiSession,
  } = useBrandPortal();
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<TakeoverMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState("");
  const [messagesReloadKey, setMessagesReloadKey] = useState(0);
  const [draft, setDraft] = useState("");
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [takeoverPending, setTakeoverPending] = useState(false);
  const [takeoverError, setTakeoverError] = useState("");
  const [confirmTakeoverOpen, setConfirmTakeoverOpen] = useState(false);
  const [sessionAction, setSessionAction] = useState<
    "approve" | "reject" | "resumeAi" | null
  >(null);
  const [sessionActionPending, setSessionActionPending] = useState(false);
  const [sessionActionError, setSessionActionError] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = sessions.filter((item) => {
    if (!normalized) return true;
    const modeLabel =
      item.status === "ESCALATED" ? "diambil alih manual" : "ai aktif";
    return (
      item.sessionName.toLowerCase().includes(normalized) ||
      item.creatorHandle.toLowerCase().includes(normalized) ||
      item.status.toLowerCase().includes(normalized) ||
      modeLabel.includes(normalized)
    );
  });

  const activeSession =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;
  const activeManual = activeSession?.status === "ESCALATED";
  const canTakeover = activeSession
    ? isTakeoverAllowed(activeSession.status)
    : false;
  const escalatedCount = sessions.filter(
    (item) => item.status === "ESCALATED"
  ).length;

  // Load real negotiation messages for the selected session
  useEffect(() => {
    const sessionId = activeSession?.id;
    if (!sessionId) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    async function loadMessages() {
      setMessagesLoading(true);
      setMessagesError("");
      try {
        const res = await apiFetch(
          `/api/negotiations/${encodeURIComponent(sessionId!)}/messages`,
          { signal }
        );
        if (signal.aborted) return;

        if (res.status === 401) {
          handleUnauthorized(router);
          return;
        }

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setMessages([]);
          setMessagesError(
            typeof data?.error === "string" && data.error
              ? data.error
              : "Gagal memuat pesan negosiasi."
          );
          return;
        }

        const data = await res.json();
        if (signal.aborted) return;
        const list: ApiMessage[] = Array.isArray(data?.messages)
          ? data.messages
          : [];
        setMessages(list.map(mapMessage));
      } catch (err: unknown) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }
        setMessages([]);
        setMessagesError("Tidak dapat terhubung ke server. Coba lagi.");
      } finally {
        if (!signal.aborted) setMessagesLoading(false);
      }
    }

    loadMessages();

    const isLiveSession =
      activeSession?.status === "INVITED" ||
      activeSession?.status === "NEGOTIATING" ||
      activeSession?.status === "PENDING_APPROVAL" ||
      activeSession?.status === "ESCALATED";

    const pollTimer = isLiveSession
      ? window.setInterval(async () => {
          if (document.visibilityState !== "visible" || sending) return;
          try {
            const res = await apiFetch(
              `/api/negotiations/${encodeURIComponent(sessionId!)}/messages`,
              { signal }
            );
            if (signal.aborted || !res.ok) return;
            const data = await res.json();
            if (signal.aborted) return;
            const list: ApiMessage[] = Array.isArray(data?.messages)
              ? data.messages
              : [];
            setMessages(list.map(mapMessage));
          } catch {
            // Transient poll error
          }
        }, 7000)
      : undefined;

    return () => {
      controller.abort();
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
    };
  }, [activeSession?.id, activeSession?.status, messagesReloadKey, router, sending]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, messagesLoading]);

  async function handleTakeover() {
    if (!activeSession || !canTakeover || takeoverPending) return;
    setTakeoverError("");
    setTakeoverPending(true);
    const result = await takeoverSessionById(activeSession.id);
    setTakeoverPending(false);
    if (!result.ok) {
      setTakeoverError(result.error || "Gagal mengambil alih sesi.");
      return;
    }
    setConfirmTakeoverOpen(false);
  }

  async function handleSendManualReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeSession || !activeManual || sending) return;
    const clean = draft.trim();
    if (!clean) {
      setFormError("Tulis pesan intervensi untuk kreator terlebih dahulu.");
      return;
    }

    setFormError("");
    setSending(true);
    const sessionId = activeSession.id;
    try {
      const res = await apiFetch(
        `/api/negotiations/${encodeURIComponent(sessionId)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body: clean }),
        }
      );
      const data = await res.json().catch(() => null);

      if (res.status === 401) {
        handleUnauthorized(router);
        return;
      }

      if (!res.ok || !data?.message) {
        setFormError(
          typeof data?.error === "string" && data.error
            ? data.error
            : "Gagal mengirim pesan."
        );
        return;
      }

      setDraft("");
      setMessages((prev) => [...prev, mapMessage(data.message)]);
    } catch {
      setFormError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Ambil Alih Chat
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Ambil alih percakapan negosiasi secara langsung saat kreator membutuhkan
          intervensi Brand Manager.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Kolom Kiri (35%): Daftar Sesi */}
        <section
          aria-label="Daftar sesi aktif dan tereskalasi"
          className="lg:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3.5 border-b border-[#F1F3F7]">
            <h2 className="text-[13.5px] font-semibold text-[#111827]">
              Daftar Sesi Kampanye
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
              {escalatedCount} sesi dalam kendali manual
            </p>
          </div>

          <div className="divide-y divide-[#F1F3F7] flex-1">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                {sessions.length === 0
                  ? "Belum ada sesi eskalasi untuk kampanye ini."
                  : "Tidak ada sesi yang cocok dengan pencarian."}
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = activeSession?.id === item.id;
                const isManual = item.status === "ESCALATED";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setFormError("");
                      setTakeoverError("");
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

                    <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isManual ? "text-[#B45309]" : "text-[#047857]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isManual ? "bg-[#D97706]" : "bg-[#10B981]"
                          }`}
                          aria-hidden="true"
                        />
                        {isManual ? "Diambil Alih Manual" : "AI Aktif"}
                      </span>
                      <span className="font-semibold text-[#111827] tabular-nums">
                        {formatIdr(item.publicFeeIdr)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Kolom Kanan (65%): Ruang Chat Intervensi Brand Manager */}
        <section
          aria-label="Ruang chat intervensi langsung"
          className="lg:col-span-8 rounded-[14px] bg-white border border-[#EAECEF] flex flex-col min-h-[540px] overflow-hidden"
        >
          {!activeSession ? (
            <div className="flex-1 flex items-center justify-center p-10 text-center text-[13px] text-[#526075]">
              {sessions.length === 0
                ? "Belum ada sesi eskalasi. Undang kreator dan jalankan negosiasi terlebih dahulu untuk membuka ruang intervensi."
                : "Pilih salah satu sesi di sebelah kiri untuk membuka ruang intervensi."}
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-[#F1F3F7] flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[15px] font-semibold text-[#111827]">
                      {activeSession.sessionName}
                    </h2>
                    <StatusPill status={activeSession.status} />
                  </div>
                  <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
                    Tawaran saat ini {formatIdr(activeSession.publicFeeIdr)},
                    proyeksi CPE{" "}
                    {activeSession.projectedCpeIdr > 0
                      ? `${formatIdr(activeSession.projectedCpeIdr)} / eng.`
                      : "—"}
                  </p>
                </div>

                {activeManual ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSessionActionError("");
                        setSessionAction("resumeAi");
                      }}
                      disabled={sessionActionPending}
                      className="min-h-[36px] rounded-[10px] border border-[#DDD6FE] bg-[#F5F3FF] px-3 text-[12px] font-semibold text-[#6D28D9] hover:bg-[#EDE9FE] transition-colors disabled:opacity-45"
                    >
                      Kembalikan ke AI
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSessionActionError("");
                        setRejectReason("");
                        setSessionAction("reject");
                      }}
                      disabled={sessionActionPending}
                      className="min-h-[36px] rounded-[10px] border border-[#FECDD3] bg-white px-3 text-[12px] font-semibold text-[#BE123C] hover:bg-[#FFF1F2] transition-colors disabled:opacity-45"
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSessionActionError("");
                        setSessionAction("approve");
                      }}
                      disabled={sessionActionPending}
                      className="min-h-[36px] rounded-[10px] bg-[#6D28D9] px-3.5 text-[12px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-45"
                    >
                      Setujui Deal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTakeoverError("");
                      setConfirmTakeoverOpen(true);
                    }}
                    disabled={!canTakeover || takeoverPending}
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[12.5px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <UserCheck
                      className="w-4 h-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Ambil Alih Sesi</span>
                  </button>
                )}
              </div>

              <div
                className={`px-5 py-2.5 border-b border-[#F1F3F7] text-[12px] flex items-center justify-between gap-2 shrink-0 ${
                  activeManual
                    ? "bg-[#FEF9EC] text-[#B45309]"
                    : "bg-[#F8FAFC] text-[#475569]"
                }`}
              >
                <span className="font-medium">
                  {activeManual
                    ? "Kendali Manual Aktif: Balasan otomatis AI dijeda. Pesan Anda dikirim langsung sebagai Brand Manager."
                    : canTakeover
                      ? "Mode AI Aktif: Klik Ambil Alih Sesi di kanan atas untuk membalas kreator secara manual."
                      : `Sesi berstatus ${getContractStatusLabel(activeSession.status)} tidak dapat diambil alih atau dibalas manual.`}
                </span>
              </div>

              <div
                ref={chatScrollRef}
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4 max-h-[380px]"
              >
                {messagesLoading ? (
                  <p className="text-center text-[12.5px] text-[#526075] py-6">
                    Memuat pesan negosiasi...
                  </p>
                ) : messagesError ? (
                  <div className="flex flex-col items-center gap-2.5 py-6 text-center">
                    <p role="alert" className="text-[12.5px] text-[#BE123C]">
                      {messagesError}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMessagesReloadKey((key) => key + 1)}
                      className="min-h-[34px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-[12px] font-semibold text-[#374151] hover:bg-[#F8FAFC]"
                    >
                      Coba Lagi
                    </button>
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-[12.5px] text-[#526075] py-6">
                    Belum ada pesan pada sesi ini.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isRight = msg.sender !== "kreator";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col gap-1 ${
                          isRight ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap ${
                            msg.sender === "brand"
                              ? "rounded-br-sm bg-[#6D28D9] text-white"
                              : msg.sender === "ai"
                                ? "rounded-br-sm bg-[#1E1035] text-white"
                                : "rounded-bl-sm bg-[#F5F7FA] text-[#111827]"
                          }`}
                        >
                          <p>{msg.text}</p>
                        </div>
                        <span className="px-1 text-[11px] text-[#526075] tabular-nums">
                          {msg.sender === "brand"
                            ? "Brand Manager (Manual)"
                            : msg.sender === "ai"
                              ? "Limetra AI"
                              : activeSession.creatorHandle}
                          {msg.time ? `, ${msg.time}` : ""}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-[#F1F3F7] px-5 py-3.5 bg-white shrink-0">
                {activeManual ? (
                  <form
                    onSubmit={handleSendManualReply}
                    className="space-y-1.5"
                    noValidate
                  >
                    <div className="flex items-center gap-2.5">
                      <label htmlFor="takeover-reply-input" className="sr-only">
                        Tulis pesan intervensi Brand Manager
                      </label>
                      <input
                        id="takeover-reply-input"
                        type="text"
                        value={draft}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          if (formError) setFormError("");
                        }}
                        disabled={sending}
                        placeholder={`Tulis balasan langsung ke ${activeSession.creatorHandle} sebagai Brand Manager...`}
                        className="flex-1 min-w-0 min-h-[42px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] placeholder:text-[#526075] focus:border-[#6D28D9] focus:outline-none disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={sending}
                        className="min-h-[42px] px-4 rounded-[10px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
                      >
                        <Send
                          className="w-4 h-4"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{sending ? "Mengirim..." : "Kirim"}</span>
                      </button>
                    </div>
                    {formError ? (
                      <p role="alert" className="text-[12px] text-[#BE123C]">
                        {formError}
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <p className="text-[12.5px] text-[#526075] py-1">
                    {activeSession.status === "NEGOTIATING" ||
                    activeSession.status === "PENDING_APPROVAL"
                      ? "Input pesan terkunci selama sesi masih dikelola otomatis oleh AI. Ambil alih sesi terlebih dahulu."
                      : "Input pesan tidak tersedia untuk status sesi ini."}
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmTakeoverOpen && activeSession !== null}
        title="Ambil Alih Sesi?"
        description={`Anda akan mengambil alih percakapan dengan ${
          activeSession?.creatorHandle ?? "kreator"
        } secara manual. Balasan otomatis AI akan dijeda dan seluruh pesan akan dikirim sebagai Brand Manager.`}
        confirmLabel="Ya, Ambil Alih Sesi"
        loadingLabel="Mengambil Alih..."
        tone="warning"
        loading={takeoverPending}
        error={takeoverError}
        onConfirm={handleTakeover}
        onClose={() => {
          if (takeoverPending) return;
          setConfirmTakeoverOpen(false);
          setTakeoverError("");
        }}
      />

      <ConfirmDialog
        open={sessionAction !== null && activeSession !== null}
        title={
          sessionAction === "approve"
            ? "Setujui Deal & Terbitkan Kontrak?"
            : sessionAction === "reject"
              ? "Tolak Penawaran Permanen?"
              : "Kembalikan Negosiasi ke AI?"
        }
        description={
          sessionAction === "approve"
            ? `Kesepakatan dengan ${activeSession?.sessionName ?? "kreator"} akan disetujui pada nilai ${formatIdr(activeSession?.publicFeeIdr ?? 0)}.`
            : sessionAction === "reject"
              ? `Sesi negosiasi dengan ${activeSession?.sessionName ?? "kreator"} akan ditutup permanen sebagai DITOLAK dan alasan Anda akan dikirim ke chat kreator.`
              : `Kendali manual dijeda dan AI Negosiator akan melanjutkan percakapan dengan ${activeSession?.sessionName ?? "kreator"}.`
        }
        confirmLabel={
          sessionAction === "approve"
            ? "Ya, Setujui Deal"
            : sessionAction === "reject"
              ? "Ya, Tolak Permanen"
              : "Ya, Kembalikan ke AI"
        }
        loadingLabel="Memproses..."
        tone={
          sessionAction === "reject"
            ? "danger"
            : "primary"
        }
        loading={sessionActionPending}
        error={sessionActionError}
        onConfirm={async () => {
          if (!activeSession || !sessionAction || sessionActionPending) return;
          if (sessionAction === "reject" && !rejectReason.trim()) {
            setSessionActionError("Mohon tulis alasan penolakan untuk kreator.");
            return;
          }
          setSessionActionError("");
          setSessionActionPending(true);
          const result =
            sessionAction === "approve"
              ? await approveHitlDeal(activeSession.id)
              : sessionAction === "reject"
                ? await rejectHitlDeal(activeSession.id, rejectReason.trim())
                : await resumeAiSession(activeSession.id);
          setSessionActionPending(false);
          if (!result.ok) {
            setSessionActionError(result.error);
            return;
          }
          setSessionAction(null);
          setRejectReason("");
          setMessagesReloadKey((k) => k + 1);
        }}
        onClose={() => {
          if (sessionActionPending) return;
          setSessionAction(null);
          setSessionActionError("");
          setRejectReason("");
        }}
      >
        {sessionAction === "reject" ? (
          <div className="space-y-1.5">
            <label
              htmlFor="takeover-reject-reason"
              className="block text-xs font-semibold text-[#334155]"
            >
              Alasan Penolakan untuk Kreator
            </label>
            <textarea
              id="takeover-reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Anggaran tidak mencukupi untuk nominal yang diminta."
              disabled={sessionActionPending}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            />
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
