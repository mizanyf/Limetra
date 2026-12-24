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
import { API_BASE } from "@/lib/api";
import { formatIdr, formatNumberId, type ContractStatus } from "@/lib/mock/types";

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
  NEGOTIATING: "text-[#C4B5FD]",
  PENDING_APPROVAL: "text-[#FCD34D]",
  AGREED: "text-[#6EE7B7]",
  ESCALATED: "text-[#FDA4AF]",
};

function getCurrentWibTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm} WIB`;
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
  const [formError, setFormError] = useState<string>("");
  const [isReplying, setIsReplying] = useState<boolean>(false);

  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [mobileDealOpen, setMobileDealOpen] = useState<boolean>(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    async function loadSession() {
      try {
        const res = await fetch(`${API_BASE}/api/negotiate/${encodeURIComponent(token)}`);
        if (!res.ok) {
          setError(res.status === 404 ? "Tautan tidak valid" : "Gagal memuat sesi");
          setLoading(false);
          return;
        }
        const data = await res.json();
        setSessionData(data);
        setStatus(data.status);
        setCurrentOfferIdr(data.dealCard.currentOfferAmount);
        setMessages(data.messages.map((m: any) => ({
          id: m.id,
          sender: m.sender,
          timestamp: new Date(m.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
          text: m.body
        })));
        setTradeOffs((data.tradeOffOptions || []).map((opt: any) => ({
          id: opt.id,
          title: opt.label,
          description: opt.description,
          cpeReliefIdr: opt.cashAdjustment,
          enabled: false
        })));
        setLoading(false);
      } catch {
        setError("Koneksi gagal");
        setLoading(false);
      }
    }
    loadSession();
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

  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (helpOpen) {
        setHelpOpen(false);
        helpTriggerRef.current?.focus();
      } else if (mobileDealOpen) {
        setMobileDealOpen(false);
        mobileDrawerTriggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [helpOpen, mobileDealOpen]);

  async function sendCreatorMessage(rawText: string) {
    const cleanText = rawText.trim();
    if (!cleanText) {
      setFormError("Mohon tulis pesan terlebih dahulu.");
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
      const res = await fetch(`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/counter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ askedAmount: currentOfferIdr, message: cleanText }),
      });

      if (!res.ok) {
        const err = await res.json();
        setFormError(err.error || "Gagal mengirim pesan");
        setIsReplying(false);
        return;
      }

      const data = await res.json();
      setMessages((prev) => [...prev, {
        id: data.aiMessage.id,
        sender: "ai",
        timestamp: new Date(data.aiMessage.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        text: data.aiMessage.body
      }]);
      setStatus(data.negotiation.status);
      setCurrentOfferIdr(data.negotiation.currentOfferAmount);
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
    const updated = tradeOffs.map((t) => t.id === id ? { ...t, enabled: !t.enabled } : t);
    setTradeOffs(updated);
    
    try {
      await fetch(`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/tradeoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeOffOptionId: id }),
      });
    } catch {
      // ponytail: silent fail, no UX blocker
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] flex items-center justify-center">
        <div className="text-white">Memuat...</div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] flex items-center justify-center">
        <div className="text-white">{error || "Data tidak ditemukan"}</div>
      </div>
    );
  }

  const activeTradeOffLabels = tradeOffs.filter((t) => t.enabled).map((t) => t.title);
  const projectedCpeIdr = 15000; // ponytail: skip client-side CPE calc, backend owns it

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M30 0l30 30-30 30L0 30z\' fill=\'%23fff\' /%3E%3C/svg%3E")', backgroundSize: '60px 60px' }} />

      <header className="relative z-10 border-b border-white/[0.08] bg-[#0E0B18]/80 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/LogoLimetra.svg" alt="" width={23} height={28} unoptimized priority className="h-7 w-auto" />
            <span className="text-sm font-semibold tracking-tight">Limetra Kreator</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium px-2.5 py-1 rounded ${STATUS_COLOR_ON_DARK[status]}`}>
              {status}
            </span>
            <button
              ref={helpTriggerRef}
              onClick={() => setHelpOpen(true)}
              className="w-8 h-8 rounded-full border border-white/10 hover:bg-white/5 flex items-center justify-center"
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

          <form onSubmit={handleFormSubmit} className="p-5 border-t border-white/[0.08]">
            {formError && <p className="text-xs text-red-400 mb-2">{formError}</p>}
            <div className="flex gap-2">
              <textarea
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ketik pesan atau nominal penawaran..."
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

        <aside className="lg:w-96 bg-[#1A0F2E]/40 border border-white/[0.08] rounded-2xl p-5 overflow-y-auto">
          <h3 className="font-bold mb-4">Deal Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Current Offer</span>
              <span className="font-semibold">{formatIdr(currentOfferIdr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Deliverables</span>
              <span>{sessionData.campaign.deliverables}</span>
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
                  <label key={opt.id} className="flex items-start gap-3 cursor-pointer p-3 rounded-lg hover:bg-white/5">
                    <input
                      type="checkbox"
                      checked={opt.enabled}
                      onChange={() => toggleTradeOff(opt.id)}
                      disabled={status !== "NEGOTIATING"}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{opt.title}</p>
                      <p className="text-xs text-slate-400 mt-1">{opt.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </>
          )}

          {status === "AGREED" && sessionData.contract.available && (
            <>
              <hr className="my-5 border-white/10" />
              <a
                href={`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/contract`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-center font-medium"
              >
                <FileText className="inline mr-2" size={16} />
                Download Kontrak
              </a>
            </>
          )}
        </aside>
      </main>

      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-5" onClick={() => setHelpOpen(false)}>
          <div className="bg-[#1A0F2E] border border-white/10 rounded-2xl p-6 max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-3">Bantuan Negosiasi</h3>
            <p className="text-sm text-slate-300">Ketik nominal penawaran atau diskusi deliverables. AI akan membantu mencapai kesepakatan terbaik.</p>
            <button onClick={() => setHelpOpen(false)} className="mt-4 w-full py-2 bg-violet-600 hover:bg-violet-700 rounded-lg">
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
