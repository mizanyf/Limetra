"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Lock,
  Printer,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Video,
  X,
} from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { formatWibTime, getCurrentWibTime } from "@/lib/format";
import { formatIdr, formatNumberId } from "@/lib/format";
import type { ContractStatus } from "@/types/limetra";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface KreatorPortalClientProps {
  token: string;
}

type DealTabId = "ringkasan" | "rincian" | "tradeoff";

type KreatorChatMessage = {
  id: string;
  sender: "ai" | "kreator";
  timestamp: string;
  text: string;
};

type KreatorTradeOffOption = {
  id: string;
  title: string;
  description: string;
  cpeReliefIdr: number;
  enabled: boolean;
};

const STATUS_COLOR_ON_DARK: Record<ContractStatus, string> = {
  INVITED: "text-[#93C5FD]",
  NEGOTIATING: "text-[#C4B5FD]",
  PENDING_APPROVAL: "text-[#FCD34D]",
  AGREED: "text-[#6EE7B7]",
  ESCALATED: "text-[#FDA4AF]",
  REJECTED: "text-[#94A3B8]",
};

const STATUS_NOTICE_ON_DARK: Partial<Record<ContractStatus, string>> = {
  PENDING_APPROVAL:
    "Penawaran Anda sudah dikirim ke brand dan sedang menunggu persetujuan.",
  AGREED: "Kesepakatan telah disetujui. Kontrak dapat diunduh di panel ringkasan.",
  ESCALATED: "Sesi ini sedang ditangani langsung oleh tim brand.",
  REJECTED: "Penawaran ini ditolak oleh brand.",
};

function normalizeSender(sender: string): "ai" | "kreator" {
  return sender === "creator" || sender === "kreator" ? "kreator" : "ai";
}

function KreatorBrandHeader() {
  return (
    <header className="relative z-10 border-b border-white/[0.08] bg-[#0E0B18]/80 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-5 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
          <Image
            src="/LogoLimetra.svg"
            alt=""
            width={23}
            height={28}
            unoptimized
            priority
            className="h-7 w-auto"
          />
          <span className="text-sm font-semibold tracking-tight">
            Limetra Kreator
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </header>
  );
}

export function KreatorPortalClient({ token }: KreatorPortalClientProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<any>(null);
  
  const [status, setStatus] = useState<ContractStatus>("NEGOTIATING");
  const [activeTab, setActiveTab] = useState<DealTabId>("ringkasan");
  const [messages, setMessages] = useState<KreatorChatMessage[]>([]);
  const [currentOfferIdr, setCurrentOfferIdr] = useState<number>(0);
  const [tradeOffs, setTradeOffs] = useState<KreatorTradeOffOption[]>([]);
  const [draftMessage, setDraftMessage] = useState<string>("");
  const [askedAmountInput, setAskedAmountInput] = useState<string>("");
  const [formError, setFormError] = useState<string>("");
  const [isReplying, setIsReplying] = useState<boolean>(false);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [startError, setStartError] = useState<string>("");
  const [tradeOffBusyId, setTradeOffBusyId] = useState<string | null>(null);
  const [tradeOffError, setTradeOffError] = useState<string>("");

  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [mobileDealOpen, setMobileDealOpen] = useState<boolean>(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSession() {
      try {
        const res = await apiFetch(`/api/negotiate/${encodeURIComponent(token)}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError(res.status === 404 ? "Tautan tidak valid" : "Gagal memuat sesi");
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (controller.signal.aborted) return;
        setSessionData(data);
        setStatus(data.status as ContractStatus);
        const initialOffer = Number(data.dealCard?.currentOfferAmount ?? 0);
        const initialAsk = Number(data.dealCard?.creatorAskedAmount ?? 0);
        setCurrentOfferIdr(initialOffer);
        setAskedAmountInput(String(initialAsk > 0 ? initialAsk : initialOffer > 0 ? initialOffer : ""));
        setMessages(data.messages.map((m: any) => ({
          id: m.id,
          sender: normalizeSender(m.sender),
          timestamp: formatWibTime(m.createdAt),
          text: m.body
        })));
        setTradeOffs((data.tradeOffOptions || []).map((opt: any) => ({
          id: opt.id,
          title: opt.label,
          description: opt.description,
          cpeReliefIdr: opt.cashAdjustment,
          enabled: Boolean(data.tradeOffApplied && data.tradeOffApplied === opt.label)
        })));
        setLoading(false);
      } catch (err: unknown) {
        if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) return;
        setError("Koneksi gagal");
        setLoading(false);
      }
    }
    loadSession();
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const el = chatScrollRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [messages, isReplying]);

  useEscapeKey(helpOpen || mobileDealOpen, () => {
    if (helpOpen) {
      setHelpOpen(false);
      helpTriggerRef.current?.focus();
    } else if (mobileDealOpen) {
      setMobileDealOpen(false);
      mobileDrawerTriggerRef.current?.focus();
    }
  });

  async function startNegotiation() {
    if (status !== "INVITED" || isStarting) return;
    setStartError("");
    setIsStarting(true);
    try {
      const res = await apiFetch(`/api/negotiate/${encodeURIComponent(token)}/start`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStartError(data.error || "Gagal memulai sesi negosiasi.");
        return;
      }
      const nextStatus = (data.status as ContractStatus) || "NEGOTIATING";
      setStatus(nextStatus);
      setSessionData((prev: any) =>
        prev ? { ...prev, status: nextStatus } : prev
      );
    } catch {
      setStartError("Koneksi gagal saat memulai negosiasi.");
    } finally {
      setIsStarting(false);
    }
  }

  async function sendCreatorMessage(rawText: string) {
    const cleanText = rawText.trim();
    if (!cleanText) {
      setFormError("Mohon tulis pesan terlebih dahulu.");
      return;
    }
    const parsedAsked = Math.round(Number(askedAmountInput));
    if (!Number.isFinite(parsedAsked) || parsedAsked <= 0) {
      setFormError("Masukkan nominal penawaran Anda (lebih dari Rp0).");
      return;
    }
    if (status !== "NEGOTIATING" || isReplying) return;

    setFormError("");
    const userMsg: KreatorChatMessage = {
      id: `msg-kr-${Date.now()}`,
      sender: "kreator",
      timestamp: getCurrentWibTime(),
      text: cleanText,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraftMessage("");
    setIsReplying(true);

    try {
      const res = await apiFetch(`/api/negotiate/${encodeURIComponent(token)}/counter`, {
        method: "POST",
        body: JSON.stringify({ askedAmount: parsedAsked, message: cleanText }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFormError(err.error || "Gagal mengirim pesan");
        setIsReplying(false);
        return;
      }

      const data = await res.json();
      const reply = data.reply;
      if (!reply || typeof reply.id !== "string" || typeof reply.body !== "string") {
        setFormError("Respons server tidak lengkap.");
        setIsReplying(false);
        return;
      }

      setMessages((prev) => [...prev, {
        id: reply.id,
        sender: "ai",
        timestamp: formatWibTime(reply.createdAt),
        text: reply.body,
      }]);

      if (typeof data.status === "string") {
        setStatus(data.status as ContractStatus);
        setSessionData((prev: any) =>
          prev ? { ...prev, status: data.status } : prev
        );
      }
      if (data.dealCard && typeof data.dealCard.currentOfferAmount === "number") {
        setCurrentOfferIdr(data.dealCard.currentOfferAmount);
      }
      if (data.blocked) {
        setFormError("Pesan diblokir oleh penyaring keamanan sebelum diproses AI.");
      }
      setIsReplying(false);
    } catch {
      setFormError("Koneksi gagal");
      setIsReplying(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCreatorMessage(draftMessage);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendCreatorMessage(draftMessage);
    }
  }

  async function toggleTradeOff(id: string) {
    if (status !== "NEGOTIATING" || tradeOffBusyId) return;
    setTradeOffError("");
    setTradeOffBusyId(id);

    try {
      const res = await apiFetch(`/api/negotiate/${encodeURIComponent(token)}/tradeoff`, {
        method: "POST",
        body: JSON.stringify({ tradeOffOptionId: id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTradeOffError(data.error || "Gagal menerapkan opsi trade-off.");
        return;
      }

      const nextStatus = (data.status as ContractStatus) || "PENDING_APPROVAL";
      setTradeOffs((prev) =>
        prev.map((t) => ({ ...t, enabled: t.id === id }))
      );
      setStatus(nextStatus);
      setSessionData((prev: any) =>
        prev
          ? {
              ...prev,
              status: nextStatus,
              tradeOffApplied: data.tradeOffApplied ?? prev.tradeOffApplied,
            }
          : prev
      );
    } catch {
      setTradeOffError("Koneksi gagal saat menerapkan opsi trade-off.");
    } finally {
      setTradeOffBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] text-white">
        <KreatorBrandHeader />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div>Memuat...</div>
        </div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] text-white">
        <KreatorBrandHeader />
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-6 text-center gap-4">
          <p role="alert" className="text-base font-medium">
            {error || "Data tidak ditemukan"}
          </p>
          <p className="text-sm text-slate-400 max-w-md">
            Mohon gunakan link negosiasi yang dikirimkan oleh Brand melalui email
            atau WhatsApp.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-violet-600 hover:bg-violet-700 text-sm font-semibold transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const deliverables: string[] = Array.isArray(sessionData.campaign.deliverables)
    ? sessionData.campaign.deliverables.filter(
        (item: unknown): item is string => typeof item === "string" && item.trim().length > 0
      )
    : typeof sessionData.campaign.deliverables === "string" && sessionData.campaign.deliverables.trim()
      ? [sessionData.campaign.deliverables.trim()]
      : [];

  const dealSummaryContent = (
    <>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">Current Offer</span>
          <span className="font-semibold">{formatIdr(currentOfferIdr)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400 shrink-0">Deliverables</span>
          <span className="text-right">
            {deliverables.length > 0 ? deliverables.join(", ") : "-"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Usage Rights</span>
          <span>{sessionData.campaign.usageRightsDays} hari</span>
        </div>
      </div>

      {tradeOffs.length > 0 && (
        <>
          <hr className="my-5 border-white/10" />
          <h3 className="font-bold mb-3">Trade-off Options</h3>
          <div className="space-y-2">
            {tradeOffs.map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 ${
                  status === "NEGOTIATING" && !tradeOffBusyId
                    ? "cursor-pointer"
                    : "cursor-not-allowed opacity-70"
                }`}
              >
                <input
                  type="checkbox"
                  checked={opt.enabled}
                  onChange={() => toggleTradeOff(opt.id)}
                  disabled={status !== "NEGOTIATING" || tradeOffBusyId !== null}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <p className="text-sm font-medium">{opt.title}</p>
                  <p className="text-xs text-slate-400 mt-1">{opt.description}</p>
                  {tradeOffBusyId === opt.id && (
                    <p className="text-xs text-slate-300 mt-1">Memproses...</p>
                  )}
                </div>
              </label>
            ))}
          </div>
          {tradeOffError && (
            <p role="alert" className="text-xs text-red-400 mt-2">
              {tradeOffError}
            </p>
          )}
        </>
      )}

      {status === "AGREED" && sessionData.contract.available && (
        <>
          <hr className="my-5 border-white/10" />
          <a
            href={`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/contract`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full min-h-[44px] py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-center font-medium"
          >
            <FileText className="inline mr-2" size={16} />
            Download Kontrak
          </a>
        </>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M30 0l30 30-30 30L0 30z\' fill=\'%23fff\' /%3E%3C/svg%3E")', backgroundSize: '60px 60px' }} />

      <header className="relative z-10 border-b border-white/[0.08] bg-[#0E0B18]/80 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
            <Image src="/LogoLimetra.svg" alt="" width={23} height={28} unoptimized priority className="h-7 w-auto" />
            <span className="text-sm font-semibold tracking-tight">Limetra Kreator</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className={`text-xs font-medium px-2.5 py-1 rounded ${STATUS_COLOR_ON_DARK[status] ?? "text-slate-300"}`}>
              {status}
            </span>
            <button
              ref={mobileDrawerTriggerRef}
              type="button"
              onClick={() => setMobileDealOpen(true)}
              aria-label="Buka ringkasan kesepakatan"
              aria-haspopup="dialog"
              aria-expanded={mobileDealOpen}
              className="lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-white/15 text-xs font-semibold hover:bg-white/5 transition-colors"
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Deal</span>
            </button>
            <button
              ref={helpTriggerRef}
              onClick={() => setHelpOpen(true)}
              className="min-h-[44px] min-w-[44px] rounded-full border border-white/10 hover:bg-white/5 flex items-center justify-center"
              aria-label="Bantuan"
            >
              ?
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-[1440px] mx-auto p-5 flex flex-col lg:flex-row gap-5 h-[calc(100vh-4rem)]">
        <section className="flex-1 flex flex-col bg-[#1A0F2E]/40 border border-white/[0.08] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-white/[0.08]">
            <h2 className="text-xl font-bold">{sessionData.campaign.title}</h2>
            <p className="text-sm text-slate-400 mt-1">{sessionData.campaign.brandName}</p>
          </div>

          {status === "INVITED" && (
            <div className="mx-5 mt-5 rounded-xl border border-sky-400/30 bg-sky-500/10 p-4">
              <p className="text-sm font-semibold text-sky-200">Undangan Negosiasi</p>
              <p className="text-xs text-slate-300 mt-1">
                Brand telah mengundang Anda. Mulai negosiasi untuk mengaktifkan chat dan opsi trade-off.
              </p>
              {startError && (
                <p role="alert" className="text-xs text-red-300 mt-2">
                  {startError}
                </p>
              )}
              <button
                type="button"
                onClick={startNegotiation}
                disabled={isStarting}
                className="mt-3 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold"
              >
                {isStarting ? "Memulai..." : "Mulai Negosiasi"}
              </button>
            </div>
          )}

          {status !== "NEGOTIATING" && status !== "INVITED" && STATUS_NOTICE_ON_DARK[status] && (
            <div className="mx-5 mt-5 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
              {STATUS_NOTICE_ON_DARK[status]}
            </div>
          )}

          <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === "kreator" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] px-4 py-3 rounded-2xl ${msg.sender === "kreator" ? "bg-violet-600" : "bg-white/10"}`}>
                  <p className="text-sm">{msg.text}</p>
                  <span className="text-xs opacity-60 mt-1 block">{msg.timestamp}</span>
                </div>
              </div>
            ))}
            {isReplying && (
              <div className="flex justify-start">
                <div className="bg-white/10 px-4 py-3 rounded-2xl">
                  <span className="text-sm">Mengetik...</span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleFormSubmit} className="p-5 border-t border-white/[0.08] space-y-2.5">
            {formError && <p role="alert" className="text-xs text-red-400">{formError}</p>}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label htmlFor="kreator-asked-amount" className="text-xs text-slate-300 shrink-0">
                Nominal Penawaran (Rp)
              </label>
              <input
                id="kreator-asked-amount"
                type="number"
                min={1}
                step={50000}
                value={askedAmountInput}
                onChange={(e) => setAskedAmountInput(e.target.value)}
                disabled={status !== "NEGOTIATING" || isReplying}
                placeholder="Contoh: 12000000"
                className="w-full sm:w-52 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
              />
            </div>
            <div className="flex gap-2">
              <textarea
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder={
                  status === "INVITED"
                    ? "Mulai negosiasi untuk mengirim pesan..."
                    : status !== "NEGOTIATING"
                      ? "Chat tidak tersedia untuk status ini."
                      : "Ketik pesan atau nominal penawaran..."
                }
                rows={2}
                disabled={status !== "NEGOTIATING" || isReplying}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status !== "NEGOTIATING" || isReplying || !draftMessage.trim()}
                className="px-6 py-3 bg-violet-600 hover:bg-violet-700 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={20} />
              </button>
            </div>
          </form>
        </section>

        <aside className="hidden lg:block lg:w-96 bg-[#1A0F2E]/40 border border-white/[0.08] rounded-2xl p-5 overflow-y-auto">
          <h3 className="font-bold mb-4">Deal Summary</h3>
          {dealSummaryContent}
        </aside>
      </main>

      {mobileDealOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-center justify-end bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-deal-summary-title"
          onClick={() => {
            setMobileDealOpen(false);
            mobileDrawerTriggerRef.current?.focus();
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto bg-[#1A0F2E] border-l border-white/10 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 id="mobile-deal-summary-title" className="text-base font-bold">
                Deal Summary
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMobileDealOpen(false);
                  mobileDrawerTriggerRef.current?.focus();
                }}
                aria-label="Tutup ringkasan kesepakatan"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {dealSummaryContent}
          </div>
        </div>
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kreator-help-title"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#1A0F2E] border border-white/10 rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <h3 id="kreator-help-title" className="text-lg font-bold">
                Bantuan Negosiasi
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Tutup bantuan negosiasi"
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-slate-300">
              Ketik nominal penawaran atau diskusi deliverables. AI akan membantu
              mencapai kesepakatan terbaik.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/dokumentasi#negosiasi"
                className="w-full min-h-[44px] inline-flex items-center justify-center rounded-lg border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Baca Panduan Lengkap
              </Link>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="w-full min-h-[44px] py-2 bg-violet-600 hover:bg-violet-700 rounded-lg text-sm font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
