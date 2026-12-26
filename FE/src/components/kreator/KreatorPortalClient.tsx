"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { FileText, Send, SlidersHorizontal, X } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import {
  formatIdr,
  formatNumberId,
  formatWibTime,
  getCurrentWibTime,
} from "@/lib/format";
import type { ContractStatus } from "@/types/limetra";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface KreatorPortalClientProps {
  token: string;
}

type DealTabId = "ringkasan" | "rincian" | "tradeoff";

interface ApiNegotiationMessage {
  id: string;
  sender: string;
  body: string;
  createdAt: string;
}

interface ApiTradeOffOption {
  id: string;
  label: string;
  description: string;
  cashAdjustment: number;
}

interface ApiDealCard {
  currentOfferAmount?: number;
  creatorAskedAmount?: number;
  publicAvgEngagement?: number;
  estimatedCpe?: number;
  roundsUsed?: number;
  maxRounds?: number;
  tradeOffApplied?: string | null;
}

interface KreatorSessionResponse {
  negotiationId?: string;
  creatorHandle?: string;
  status: ContractStatus;
  tradeOffApplied?: string | null;
  campaign: {
    title: string;
    brandName: string;
    deliverables?: string | string[];
    usageRightsDays?: number;
  };
  dealCard?: ApiDealCard;
  messages: ApiNegotiationMessage[];
  tradeOffOptions?: ApiTradeOffOption[];
  contract?: {
    available: boolean;
    agreedAmount?: number;
    approvedAt?: string | null;
  };
}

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

const DEAL_TABS: Array<{ id: DealTabId; label: string }> = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "rincian", label: "Rincian Deal" },
  { id: "tradeoff", label: "Trade-Off" },
];

const STATUS_COLOR_ON_DARK: Record<ContractStatus, string> = {
  INVITED: "text-[#93C5FD]",
  NEGOTIATING: "text-[#C4B5FD]",
  PENDING_APPROVAL: "text-[#FCD34D]",
  AGREED: "text-[#6EE7B7]",
  ESCALATED: "text-[#FDA4AF]",
  REJECTED: "text-[#CBD5E1]",
};

const STATUS_BADGE_ON_LIGHT: Record<ContractStatus, string> = {
  INVITED: "bg-[#EFF6FF] text-[#1D4ED8]",
  NEGOTIATING: "bg-[#F5F3FF] text-[#5B21B6]",
  PENDING_APPROVAL: "bg-[#FEF9EC] text-[#B45309]",
  AGREED: "bg-[#ECFDF5] text-[#047857]",
  ESCALATED: "bg-[#FFF1F2] text-[#BE123C]",
  REJECTED: "bg-[#F1F5F9] text-[#475569]",
};

const STATUS_LABEL_FOR_CREATOR: Record<ContractStatus, string> = {
  INVITED: "Menunggu Dimulai",
  NEGOTIATING: "Negosiasi Aktif",
  PENDING_APPROVAL: "Menunggu Persetujuan Brand",
  AGREED: "Kesepakatan Disetujui",
  ESCALATED: "Ditangani Tim Brand",
  REJECTED: "Penawaran Ditolak",
};

const STATUS_NOTICE_ON_LIGHT: Partial<Record<ContractStatus, string>> = {
  PENDING_APPROVAL:
    "Penawaran Anda sudah dikirim ke brand dan sedang menunggu persetujuan.",
  AGREED:
    "Kesepakatan telah disetujui. Kontrak PDF resmi sudah tersedia untuk diunduh.",
  ESCALATED: "Sesi ini sedang ditangani langsung oleh tim brand.",
  REJECTED: "Penawaran ini ditolak oleh brand.",
};

function normalizeSender(sender: string): "ai" | "kreator" {
  return sender === "creator" || sender === "kreator" ? "kreator" : "ai";
}

function KreatorBrandHeader() {
  return (
    <header className="sticky top-0 z-30 h-14 shrink-0 bg-[#0E0B18] border-b border-white/10 text-white">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 shrink-0 min-h-[44px] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
        >
          <Image
            src="/LogoLimetra.svg"
            alt=""
            width={23}
            height={28}
            unoptimized
            style={{ width: "auto" }}
            className="h-6 sm:h-7 w-auto object-contain shrink-0"
          />
          <span className="text-[15px] font-semibold tracking-tight text-white whitespace-nowrap">
            Limetra
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-lg border border-white/15 text-xs font-medium text-[#E2E8F0] hover:bg-white/10 transition-colors shrink-0 whitespace-nowrap"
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
  const [sessionData, setSessionData] = useState<KreatorSessionResponse | null>(
    null
  );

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
        const res = await apiFetch(
          `/api/negotiate/${encodeURIComponent(token)}`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError(
            res.status === 404 ? "Tautan tidak valid" : "Gagal memuat sesi"
          );
          setLoading(false);
          return;
        }
        const data = (await res.json()) as KreatorSessionResponse;
        if (controller.signal.aborted) return;
        setSessionData(data);
        setStatus(data.status as ContractStatus);
        const initialOffer = Number(data.dealCard?.currentOfferAmount ?? 0);
        const initialAsk = Number(data.dealCard?.creatorAskedAmount ?? 0);
        setCurrentOfferIdr(initialOffer);
        setAskedAmountInput(
          String(
            initialAsk > 0 ? initialAsk : initialOffer > 0 ? initialOffer : ""
          )
        );
        setMessages(
          (data.messages || []).map((m: ApiNegotiationMessage) => ({
            id: m.id,
            sender: normalizeSender(m.sender),
            timestamp: formatWibTime(m.createdAt),
            text: m.body,
          }))
        );
        setTradeOffs(
          (data.tradeOffOptions || []).map((opt: ApiTradeOffOption) => ({
            id: opt.id,
            title: opt.label,
            description: opt.description,
            cpeReliefIdr: opt.cashAdjustment,
            enabled: Boolean(
              data.tradeOffApplied && data.tradeOffApplied === opt.label
            ),
          }))
        );
        setLoading(false);
      } catch (err: unknown) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }
        setError("Koneksi gagal");
        setLoading(false);
      }
    }
    loadSession();
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    const isActiveStatus =
      status === "INVITED" ||
      status === "NEGOTIATING" ||
      status === "PENDING_APPROVAL" ||
      status === "ESCALATED";
    if (!isActiveStatus) return;

    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible" || isReplying) return;
      try {
        const res = await apiFetch(
          `/api/negotiate/${encodeURIComponent(token)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as KreatorSessionResponse;
        setSessionData(data);
        setStatus(data.status as ContractStatus);
        const offer = Number(data.dealCard?.currentOfferAmount ?? 0);
        if (offer > 0) setCurrentOfferIdr(offer);
        setMessages(
          (data.messages || []).map((m: ApiNegotiationMessage) => ({
            id: m.id,
            sender: normalizeSender(m.sender),
            timestamp: formatWibTime(m.createdAt),
            text: m.body,
          }))
        );
      } catch {
        // Polling failure is transient; next tick will retry
      }
    }, 7000);

    return () => window.clearInterval(timer);
  }, [token, status, isReplying]);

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
      const res = await apiFetch(
        `/api/negotiate/${encodeURIComponent(token)}/start`,
        { method: "POST" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStartError(data.error || "Gagal memulai sesi negosiasi.");
        return;
      }
      const nextStatus = (data.status as ContractStatus) || "NEGOTIATING";
      setStatus(nextStatus);
      setSessionData((prev) =>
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
    const rawTrimmed = askedAmountInput.trim();
    const rawParsed = rawTrimmed ? Math.round(Number(rawTrimmed)) : 0;
    if (
      status === "NEGOTIATING" &&
      rawTrimmed !== "" &&
      (!Number.isFinite(rawParsed) || rawParsed < 0)
    ) {
      setFormError("Nominal penawaran harus berupa angka yang valid.");
      return;
    }
    if ((status !== "NEGOTIATING" && status !== "ESCALATED") || isReplying) {
      return;
    }

    setFormError("");
    const optimisticId = `msg-kr-${Date.now()}`;
    const userMsg: KreatorChatMessage = {
      id: optimisticId,
      sender: "kreator",
      timestamp: getCurrentWibTime(),
      text: cleanText,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraftMessage("");
    setIsReplying(true);

    try {
      const parsedAsked =
        Number.isFinite(rawParsed) && rawParsed > 0 ? rawParsed : 0;
      const res = await apiFetch(
        `/api/negotiate/${encodeURIComponent(token)}/counter`,
        {
          method: "POST",
          body: JSON.stringify({
            askedAmount: parsedAsked,
            message: cleanText,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
        setDraftMessage(cleanText);
        setFormError(err.error || "Gagal mengirim pesan");
        setIsReplying(false);
        return;
      }

      const data = await res.json();
      if (data.manualMode) {
        setIsReplying(false);
        return;
      }

      const reply = data.reply;
      if (
        !reply ||
        typeof reply.id !== "string" ||
        typeof reply.body !== "string"
      ) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
        setDraftMessage(cleanText);
        setFormError("Respons server tidak lengkap.");
        setIsReplying(false);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: reply.id,
          sender: "ai",
          timestamp: formatWibTime(reply.createdAt),
          text: reply.body,
        },
      ]);

      if (typeof data.status === "string") {
        setStatus(data.status as ContractStatus);
        setSessionData((prev) =>
          prev
            ? {
                ...prev,
                status: data.status as ContractStatus,
                dealCard: data.dealCard
                  ? { ...prev.dealCard, ...data.dealCard }
                  : prev.dealCard,
              }
            : prev
        );
      }
      if (data.dealCard && typeof data.dealCard.currentOfferAmount === "number") {
        setCurrentOfferIdr(data.dealCard.currentOfferAmount);
      }
      if (data.blocked) {
        setFormError(
          "Pesan diblokir oleh penyaring keamanan sebelum diproses AI."
        );
      }
      setIsReplying(false);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setDraftMessage(cleanText);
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

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentId: DealTabId,
    scopePrefix: "desktop" | "mobile"
  ) {
    const order: DealTabId[] = ["ringkasan", "rincian", "tradeoff"];
    const idx = order.indexOf(currentId);
    if (idx === -1) return;

    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % order.length;
    if (event.key === "ArrowLeft")
      nextIdx = (idx - 1 + order.length) % order.length;
    if (nextIdx === null) return;

    event.preventDefault();
    const targetTab = order[nextIdx];
    setActiveTab(targetTab);
    document.getElementById(`${scopePrefix}-tab-${targetTab}`)?.focus();
  }

  async function toggleTradeOff(id: string) {
    if (status !== "NEGOTIATING" || tradeOffBusyId) return;
    setTradeOffError("");
    setTradeOffBusyId(id);

    try {
      const res = await apiFetch(
        `/api/negotiate/${encodeURIComponent(token)}/tradeoff`,
        {
          method: "POST",
          body: JSON.stringify({ tradeOffOptionId: id }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTradeOffError(data.error || "Gagal menerapkan opsi trade-off.");
        return;
      }

      const nextStatus = (data.status as ContractStatus) || "PENDING_APPROVAL";
      setTradeOffs((prev) => prev.map((t) => ({ ...t, enabled: t.id === id })));
      setStatus(nextStatus);
      setSessionData((prev) =>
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
      <div className="min-h-[100dvh] flex flex-col bg-[#F7F8FB] text-[#0F172A]">
        <KreatorBrandHeader />
        <div className="flex-1 flex items-center justify-center px-6 text-sm text-[#526075]">
          Memuat sesi negosiasi...
        </div>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#F7F8FB] text-[#0F172A]">
        <KreatorBrandHeader />
        <div className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#EAECEF] p-6 sm:p-8 text-center space-y-3">
            <p role="alert" className="text-base font-semibold text-[#0F172A]">
              {error || "Data tidak ditemukan"}
            </p>
            <p className="text-sm text-[#526075] leading-relaxed">
              Mohon gunakan tautan negosiasi yang dikirimkan oleh Brand melalui
              email atau WhatsApp.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-sm font-semibold text-white transition-colors"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const deliverables: string[] = Array.isArray(sessionData.campaign.deliverables)
    ? sessionData.campaign.deliverables.filter(
        (item: unknown): item is string =>
          typeof item === "string" && item.trim().length > 0
      )
    : typeof sessionData.campaign.deliverables === "string" &&
        sessionData.campaign.deliverables.trim()
      ? [sessionData.campaign.deliverables.trim()]
      : [];

  const publicAvgEngagement = Number(
    sessionData.dealCard?.publicAvgEngagement ?? 0
  );
  const creatorAskedAmount = Number(
    sessionData.dealCard?.creatorAskedAmount ?? (Number(askedAmountInput) || 0)
  );
  const projectedCpeIdr =
    publicAvgEngagement > 0
      ? Math.round(currentOfferIdr / publicAvgEngagement)
      : Number(sessionData.dealCard?.estimatedCpe ?? 0);
  const roundsUsed = sessionData.dealCard?.roundsUsed;
  const maxRounds = sessionData.dealCard?.maxRounds;
  const activeTradeOffLabel =
    sessionData.tradeOffApplied ||
    tradeOffs.find((t) => t.enabled)?.title ||
    null;

  function renderDealCardContent(scopePrefix: "desktop" | "mobile") {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div
          role="tablist"
          aria-label="Detail kesepakatan"
          className="flex border-b border-[#F1F3F7] px-5 shrink-0"
        >
          {DEAL_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`${scopePrefix}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${scopePrefix}-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, tab.id, scopePrefix)}
                className={`flex-1 min-h-[44px] text-[13px] font-semibold transition-colors border-b-2 -mb-px ${
                  isActive
                    ? "border-[#6D28D9] text-[#5B21B6]"
                    : "border-transparent text-[#526075] hover:text-[#0F172A]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-4 space-y-5">
          {activeTab === "ringkasan" && (
            <div
              id={`${scopePrefix}-panel-ringkasan`}
              role="tabpanel"
              aria-labelledby={`${scopePrefix}-tab-ringkasan`}
              className="space-y-4 text-[13.5px] min-w-0"
            >
              <div className="pb-4 border-b border-[#F1F3F7]">
                <p className="text-[12px] text-[#526075]">Kampanye</p>
                <p className="font-semibold text-[#0F172A] mt-0.5 break-words">
                  {sessionData?.campaign.title}
                </p>
                <p className="text-[12.5px] text-[#526075] mt-0.5 break-words">
                  {sessionData?.campaign.brandName}
                </p>
              </div>

              <div className="space-y-3 pb-4 border-b border-[#F1F3F7]">
                <div className="flex justify-between gap-4">
                  <span className="text-[#526075] shrink-0">Deliverables</span>
                  <span className="text-right font-medium text-[#0F172A] break-words min-w-0">
                    {deliverables.length > 0 ? deliverables.join(", ") : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#526075] shrink-0">Hak Pakai</span>
                  <span className="font-medium tabular-nums text-[#0F172A] shrink-0">
                    {sessionData?.campaign.usageRightsDays ?? 30} hari
                  </span>
                </div>
                {activeTradeOffLabel && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#526075] shrink-0">
                      Trade-Off Aktif
                    </span>
                    <span className="text-right font-medium text-[#5B21B6] break-words min-w-0">
                      {activeTradeOffLabel}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <div>
                  <p className="text-[12px] text-[#526075]">
                    Posisi Tawaran Aktif
                  </p>
                  <p className="text-[12px] text-[#5B21B6] font-medium mt-0.5">
                    {activeTradeOffLabel
                      ? "Dengan kompensasi non-tunai"
                      : "Tanpa tambahan non-tunai"}
                  </p>
                </div>
                <p className="text-[17px] font-bold text-[#0F172A] tabular-nums shrink-0">
                  {formatIdr(currentOfferIdr)}
                </p>
              </div>
            </div>
          )}

          {activeTab === "rincian" && (
            <div
              id={`${scopePrefix}-panel-rincian`}
              role="tabpanel"
              aria-labelledby={`${scopePrefix}-tab-rincian`}
              className="space-y-4 text-[13px]"
            >
              <div className="pb-4 border-b border-[#F1F3F7]">
                <p className="text-[12px] text-[#526075]">
                  Nominal Tawaran Aktif
                </p>
                <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                  {formatIdr(currentOfferIdr)}
                </p>
                {creatorAskedAmount > 0 && (
                  <p className="text-[12px] text-[#526075] mt-1 tabular-nums">
                    Permintaan Anda {formatIdr(creatorAskedAmount)}
                  </p>
                )}
              </div>

              <dl className="space-y-2.5 pb-4 border-b border-[#F1F3F7]">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#526075]">Estimasi Engagement</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums">
                    {publicAvgEngagement > 0
                      ? formatNumberId(publicAvgEngagement)
                      : "-"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#526075]">Proyeksi CPE</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums">
                    {projectedCpeIdr > 0
                      ? `${formatIdr(projectedCpeIdr)} / eng`
                      : "-"}
                  </dd>
                </div>
                {typeof roundsUsed === "number" &&
                  typeof maxRounds === "number" && (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#526075]">Putaran Negosiasi</dt>
                      <dd className="font-semibold text-[#0F172A] tabular-nums">
                        {roundsUsed} / {maxRounds}
                      </dd>
                    </div>
                  )}
              </dl>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[#526075]">Status Sesi</span>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-semibold ${STATUS_BADGE_ON_LIGHT[status]}`}
                >
                  {STATUS_LABEL_FOR_CREATOR[status] ?? status}
                </span>
              </div>
            </div>
          )}

          {activeTab === "tradeoff" && (
            <div
              id={`${scopePrefix}-panel-tradeoff`}
              role="tabpanel"
              aria-labelledby={`${scopePrefix}-tab-tradeoff`}
              className="space-y-4"
            >
              <p className="text-[12.5px] leading-relaxed text-[#526075] pb-3 border-b border-[#F1F3F7]">
                Pilih nilai tambah non-tunai untuk memperbesar peluang
                persetujuan tanpa memotong tarif tunai Anda.
              </p>

              {tradeOffs.length > 0 ? (
                <div className="divide-y divide-[#F1F3F7]">
                  {tradeOffs.map((option) => {
                    const isDisabled =
                      status !== "NEGOTIATING" || tradeOffBusyId !== null;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="switch"
                        aria-checked={option.enabled}
                        disabled={isDisabled}
                        onClick={() => toggleTradeOff(option.id)}
                        className={`w-full py-3.5 first:pt-1 flex items-start justify-between gap-4 text-left transition-colors rounded-lg px-1.5 -mx-1.5 min-h-[44px] ${
                          isDisabled
                            ? "opacity-65 cursor-not-allowed"
                            : "hover:bg-[#FAF9FF] cursor-pointer"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <p className="text-[13.5px] font-medium text-[#0F172A]">
                              {option.title}
                            </p>
                            {option.cpeReliefIdr !== 0 && (
                              <span className="text-[12px] font-medium text-[#5B21B6] tabular-nums">
                                {option.cpeReliefIdr > 0 ? "+" : ""}
                                {formatIdr(option.cpeReliefIdr)}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#526075] leading-relaxed mt-0.5">
                            {option.description}
                          </p>
                          {tradeOffBusyId === option.id && (
                            <p className="text-[11.5px] text-[#5B21B6] mt-1 font-medium">
                              Memproses...
                            </p>
                          )}
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors p-0.5 ${
                            option.enabled
                              ? "bg-[#6D28D9] border-[#6D28D9] justify-end"
                              : "bg-[#E2E8F0] border-[#94A3B8] justify-start"
                          }`}
                        >
                          <span className="h-4.5 w-4.5 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12.5px] text-[#526075]">
                  Belum ada opsi trade-off tambahan untuk kampanye ini.
                </p>
              )}

              {tradeOffError && (
                <p role="alert" className="text-xs text-[#BE123C]">
                  {tradeOffError}
                </p>
              )}

              {projectedCpeIdr > 0 && (
                <div className="pt-3 border-t border-[#F1F3F7] flex items-center justify-between gap-4 text-[13px]">
                  <span className="text-[#526075]">Proyeksi CPE saat ini</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {formatIdr(projectedCpeIdr)} / eng
                  </span>
                </div>
              )}
            </div>
          )}

          {status === "AGREED" && sessionData?.contract?.available && (
            <div className="pt-4 border-t border-[#F1F3F7]">
              <a
                href={`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/contract`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center w-full min-h-[44px] py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-center text-[13.5px] font-semibold transition-colors"
              >
                <FileText className="inline mr-2" size={16} aria-hidden="true" />
                Unduh Kontrak PDF
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#F7F8FB] text-[#0F172A]">
      {/* Topbar ramping 1 baris (#0E0B18) */}
      <header className="relative z-30 h-14 shrink-0 bg-[#0E0B18] border-b border-white/10 text-white">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 shrink-0 min-h-[44px] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
            >
              <Image
                src="/LogoLimetra.svg"
                alt=""
                width={23}
                height={28}
                unoptimized
                style={{ width: "auto" }}
                className="h-6 sm:h-7 w-auto object-contain shrink-0"
              />
              <span className="text-[15px] font-semibold tracking-tight text-white whitespace-nowrap">
                Limetra
              </span>
            </Link>

            <span
              className="hidden sm:block h-4 w-px bg-white/15 shrink-0"
              aria-hidden="true"
            />

            <div className="hidden sm:flex items-center gap-2 text-[13px] min-w-0">
              <span className="font-medium text-[#E2E8F0] truncate">
                {sessionData.campaign.title}
              </span>
              {sessionData.creatorHandle && (
                <span className="text-[#94A3B8] shrink-0">
                  {sessionData.creatorHandle}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className={`hidden md:inline-block text-[12px] font-semibold tracking-wide ${STATUS_COLOR_ON_DARK[status]}`}
            >
              {STATUS_LABEL_FOR_CREATOR[status] ?? status}
            </span>

            <button
              ref={mobileDrawerTriggerRef}
              type="button"
              onClick={() => setMobileDealOpen(true)}
              aria-label="Buka ringkasan kesepakatan"
              aria-haspopup="dialog"
              aria-expanded={mobileDealOpen}
              className="lg:hidden shrink-0 inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Deal</span>
            </button>

            <button
              ref={helpTriggerRef}
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Bantuan"
              className="shrink-0 min-h-[40px] min-w-[40px] sm:min-w-0 sm:px-2.5 rounded-lg sm:rounded-md border border-white/15 sm:border-transparent text-[13px] font-medium text-[#CBD5E1] hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors"
            >
              <span className="sm:hidden">?</span>
              <span className="hidden sm:inline">Bantuan</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Split-Screen Minimalis */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto p-0 md:px-6 md:py-5 flex flex-col overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.63fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] gap-0 lg:gap-6 flex-1 min-h-0">
          {/* Kolom Kiri: Ruang Chat Minimalis */}
          <section
            aria-label="Ruang negosiasi kampanye"
            className="bg-white md:border md:border-[#EAECEF] md:rounded-2xl flex flex-col min-h-0 h-full overflow-hidden"
          >
            {/* Header Kampanye */}
            <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#F1F3F7]">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <h1 className="text-[15px] sm:text-[16px] font-semibold text-[#0F172A] leading-snug break-words">
                  {sessionData.campaign.title}
                </h1>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide shrink-0 ${STATUS_BADGE_ON_LIGHT[status]}`}
                >
                  {STATUS_LABEL_FOR_CREATOR[status] ?? status}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 flex-wrap text-[12.5px] text-[#526075]">
                <span className="truncate">
                  {sessionData.campaign.brandName}
                  {sessionData.creatorHandle
                    ? `, ${sessionData.creatorHandle}`
                    : ""}
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums shrink-0">
                  {formatIdr(currentOfferIdr)}
                </span>
              </div>
            </div>

            {/* Banner Status In-Flow (bukan absolute/sticky, anti overlap) */}
            {status === "INVITED" && (
              <div className="shrink-0 mx-4 sm:mx-5 mt-3.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 sm:p-4">
                <p className="text-[13.5px] font-semibold text-[#1E3A8A]">
                  Undangan Negosiasi
                </p>
                <p className="text-[12.5px] text-[#334155] mt-1 leading-relaxed">
                  Brand telah mengundang Anda. Mulai negosiasi untuk mengaktifkan
                  ruang chat dan opsi trade-off.
                </p>
                {startError && (
                  <p role="alert" className="text-xs text-[#BE123C] mt-2">
                    {startError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={startNegotiation}
                  disabled={isStarting}
                  className="mt-3 inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-50 disabled:cursor-not-allowed text-[13px] font-semibold text-white transition-colors"
                >
                  {isStarting ? "Memulai..." : "Mulai Negosiasi"}
                </button>
              </div>
            )}

            {status !== "NEGOTIATING" &&
              status !== "INVITED" &&
              STATUS_NOTICE_ON_LIGHT[status] && (
                <div className="shrink-0 px-4 sm:px-5 py-2.5 bg-[#F8FAFC] border-b border-[#F1F3F7] text-[12.5px] text-[#334155] leading-relaxed">
                  {STATUS_NOTICE_ON_LIGHT[status]}
                </div>
              )}

            {/* Thread Chat Scrollable */}
            <div
              ref={chatScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pt-4 pb-4 space-y-3.5"
            >
              {messages.map((msg) => {
                const isKreator = msg.sender === "kreator";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isKreator ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[78%] px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl break-words ${
                        isKreator
                          ? "bg-[#6D28D9] text-white rounded-tr-sm"
                          : "bg-[#F8FAFC] border border-[#EAECEF] text-[#0F172A] rounded-tl-sm"
                      }`}
                    >
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>
                      <span
                        className={`text-[11px] mt-1.5 block tabular-nums ${
                          isKreator ? "text-white/75" : "text-[#64748B]"
                        }`}
                      >
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}
              {isReplying && (
                <div className="flex justify-start">
                  <div className="bg-[#F8FAFC] border border-[#EAECEF] text-[#526075] px-4 py-2.5 rounded-2xl rounded-tl-sm">
                    <span className="text-[13px]">Sedang membalas...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Adaptif (Form Aktif vs Strip Read-Only Ringkas) */}
            {status === "NEGOTIATING" || status === "ESCALATED" ? (
              <form
                onSubmit={handleFormSubmit}
                className="shrink-0 px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-4 border-t border-[#F1F3F7] bg-white space-y-2.5"
              >
                {status === "ESCALATED" && (
                  <p className="text-[11.5px] font-medium text-[#6D28D9] bg-[#F5F3FF] border border-[#EDE9FE] rounded-lg px-3 py-1.5">
                    Sesi ditangani langsung oleh Brand Manager. Pesan Anda akan diteruskan ke tim brand.
                  </p>
                )}
                {formError && (
                  <p role="alert" className="text-xs text-[#BE123C]">
                    {formError}
                  </p>
                )}
                {status === "NEGOTIATING" && (
                  <div className="space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5">
                      <label
                        htmlFor="kreator-asked-amount"
                        className="text-[12px] font-medium text-[#526075] shrink-0"
                      >
                        Nominal Penawaran (Rp)
                      </label>
                      <input
                        id="kreator-asked-amount"
                        type="number"
                        min={0}
                        max={100000000000}
                        step={50000}
                        value={askedAmountInput}
                        onChange={(e) => setAskedAmountInput(e.target.value)}
                        disabled={isReplying}
                        placeholder="Kosongkan jika hanya bertanya"
                        className="w-full sm:w-52 min-h-[42px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-base md:text-sm text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9] disabled:opacity-50"
                      />
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Kosongkan atau biarkan nominal sama untuk tanya jawab brief/jadwal tanpa memakan ronde negosiasi.
                    </p>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Tulis pesan atau alasan penawaran Anda..."
                    rows={2}
                    disabled={isReplying}
                    className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-base md:text-sm text-[#0F172A] placeholder:text-[#94A3B8] resize-none focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9] disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isReplying || !draftMessage.trim()}
                    aria-label="Kirim pesan"
                    className="shrink-0 min-h-[46px] min-w-[48px] px-4 sm:px-5 py-3 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-xl flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send size={18} aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : status === "AGREED" ? (
              <div className="shrink-0 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-4 border-t border-[#F1F3F7] bg-[#F8FAFC] space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-semibold text-[#047857]">
                    Kesepakatan telah disetujui
                  </span>
                  <span className="font-bold text-[#0F172A] tabular-nums">
                    {formatIdr(currentOfferIdr)}
                  </span>
                </div>
                {sessionData.contract?.available && (
                  <a
                    href={`${API_BASE}/api/negotiate/${encodeURIComponent(token)}/contract`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center w-full min-h-[44px] py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-[13.5px] font-semibold transition-colors"
                  >
                    <FileText
                      className="inline mr-2"
                      size={16}
                      aria-hidden="true"
                    />
                    Unduh Kontrak PDF
                  </a>
                )}
              </div>
            ) : status === "PENDING_APPROVAL" ? (
              <div className="shrink-0 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-3.5 border-t border-[#F1F3F7] bg-[#F8FAFC] flex items-center justify-between gap-3">
                <p className="text-[12.5px] text-[#334155] leading-relaxed">
                  Tawaran sedang ditinjau oleh tim brand. Chat dikunci sementara.
                </p>
                <button
                  type="button"
                  onClick={() => setMobileDealOpen(true)}
                  className="lg:hidden shrink-0 min-h-[40px] px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
                >
                  Lihat Deal
                </button>
              </div>
            ) : (
              <div className="shrink-0 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-3.5 border-t border-[#F1F3F7] bg-[#F8FAFC]">
                <p className="text-[12.5px] text-[#526075] leading-relaxed">
                  {status === "INVITED"
                    ? "Klik tombol Mulai Negosiasi di atas untuk membuka ruang chat."
                    : "Sesi negosiasi ini telah ditutup."}
                </p>
              </div>
            )}
          </section>

          {/* Kolom Kanan (Desktop): 1 Kartu Putih Tunggal dengan 3 Tab */}
          <aside className="hidden lg:flex flex-col min-h-0 h-full bg-white border border-[#EAECEF] rounded-2xl overflow-hidden">
            {renderDealCardContent("desktop")}
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Sheet / Drawer "Deal" */}
      {mobileDealOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center sm:justify-end bg-[#0E0B18]/50 backdrop-blur-[2px]"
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
            className="w-full sm:max-w-sm max-h-[85dvh] flex flex-col overflow-hidden rounded-t-2xl sm:rounded-t-none sm:rounded-l-2xl bg-white border-t sm:border-t-0 sm:border-l border-[#EAECEF] shadow-2xl text-[#0F172A]"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 shrink-0" />
            <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3 border-b border-[#F1F3F7]">
              <h2
                id="mobile-deal-summary-title"
                className="text-[15px] font-semibold text-[#0F172A]"
              >
                Detail Kesepakatan
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMobileDealOpen(false);
                  mobileDrawerTriggerRef.current?.focus();
                }}
                aria-label="Tutup ringkasan kesepakatan"
                className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col pb-[env(safe-area-inset-bottom)]">
              {renderDealCardContent("mobile")}
            </div>
          </div>
        </div>
      )}

      {/* Modal Bantuan */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E0B18]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kreator-help-title"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white border border-[#EAECEF] rounded-2xl p-6 shadow-2xl text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <h3
                id="kreator-help-title"
                className="text-[16px] font-semibold text-[#0F172A]"
              >
                Bantuan Negosiasi
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Tutup bantuan negosiasi"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="text-[13.5px] text-[#526075] leading-relaxed">
              Masukkan nominal penawaran beserta catatan Anda pada kolom chat,
              atau aktifkan opsi kompensasi non-tunai di tab Trade-Off untuk
              mempercepat persetujuan brand.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/dokumentasi#negosiasi"
                className="w-full min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] text-[13.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Baca Panduan Lengkap
              </Link>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="w-full min-h-[44px] py-2.5 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-xl text-[13.5px] font-semibold transition-colors"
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
