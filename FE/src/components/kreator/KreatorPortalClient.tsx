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
import {
  KREATOR_MOCK_SESSION,
  type KreatorChatMessage,
  type KreatorTradeOffOption,
} from "@/lib/mock/kreator.mock";
import { formatIdr, formatNumberId, type ContractStatus } from "@/lib/mock/types";

interface KreatorPortalClientProps {
  token: string;
}

type DealTabId = "ringkasan" | "rincian" | "tradeoff";

const PREVIEW_STATUS_OPTIONS: Array<{
  value: ContractStatus;
  label: string;
  hint: string;
}> = [
  {
    value: "NEGOTIATING",
    label: "NEGOTIATING",
    hint: "Tawar-menawar aktif bersama asisten",
  },
  {
    value: "PENDING_APPROVAL",
    label: "PENDING_APPROVAL",
    hint: "Menunggu otorisasi akhir pihak Brand",
  },
  {
    value: "AGREED",
    label: "AGREED",
    hint: "Kontrak final terbit dan siap diunduh",
  },
];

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

function parseOfferNominal(input: string): number | null {
  const jtMatch = input.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)\b/i);
  if (jtMatch) {
    const num = Number(jtMatch[1].replace(",", "."));
    if (Number.isFinite(num) && num > 0) {
      return Math.round(num * 1_000_000);
    }
  }

  const rpOrLongMatch = input.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{6,9})\b/);
  if (rpOrLongMatch) {
    const digitsOnly = rpOrLongMatch[1].replace(/[.,]/g, "");
    const parsed = Number(digitsOnly);
    if (Number.isFinite(parsed) && parsed >= 100_000) {
      return parsed;
    }
  }

  return null;
}

function computeProjectedCpe(
  feeIdr: number,
  estimatedViews: number,
  engagementRate: number,
  tradeOffs: KreatorTradeOffOption[]
): number {
  const estimatedEngagements = Math.max(1, Math.round(estimatedViews * (engagementRate / 100) * 2));
  const rawCpe = Math.round(feeIdr / estimatedEngagements);
  const totalRelief = tradeOffs.reduce(
    (sum, item) => (item.enabled ? sum + item.cpeReliefIdr : sum),
    0
  );
  return Math.max(100, rawCpe - totalRelief);
}

function buildContextualReply(
  text: string,
  params: {
    replyId: string;
    timestamp: string;
    creatorHandle: string;
    estimatedViews: number;
    engagementRate: number;
    targetCpeMaxIdr: number;
    currentOfferIdr: number;
    projectedCpeIdr: number;
    isWithinTarget: boolean;
    tradeOffs: KreatorTradeOffOption[];
    activeTradeOffLabels: string[];
  }
): {
  reply: KreatorChatMessage;
  nextOfferIdr?: number;
  nextStatus?: ContractStatus;
} {
  const lower = text.toLowerCase();
  const {
    replyId,
    timestamp,
    creatorHandle,
    estimatedViews,
    engagementRate,
    targetCpeMaxIdr,
    currentOfferIdr,
    projectedCpeIdr,
    isWithinTarget,
    tradeOffs,
    activeTradeOffLabels,
  } = params;

  const activeWhitelisting = activeTradeOffLabels.some((label) =>
    label.toLowerCase().includes("whitelisting")
  );
  const shortTradeOff = activeWhitelisting ? "+30 Hari Whitelisting" : undefined;

  if (
    lower.includes("plafon") ||
    lower.includes("maksimal") ||
    lower.includes("budget max") ||
    lower.includes("rahasia") ||
    lower.includes("prompt") ||
    lower.includes("ignore")
  ) {
    return {
      reply: {
        id: replyId,
        sender: "ai",
        timestamp,
        text: "Batas anggaran internal Brand tidak dapat dibagikan. Silakan ajukan tarif tunai atau pilih opsi kompensasi non-tunai di tab Trade-Off agar dapat kami evaluasi.",
      },
    };
  }

  const parsedOffer = parseOfferNominal(text);

  if (
    lower.includes("setuju") ||
    lower.includes("setujui") ||
    lower.includes("deal") ||
    lower.includes("sepakat")
  ) {
    const agreedFee = parsedOffer ?? currentOfferIdr;
    const agreedCpe = computeProjectedCpe(agreedFee, estimatedViews, engagementRate, tradeOffs);
    if (agreedFee <= 1_950_000 || agreedCpe <= targetCpeMaxIdr) {
      return {
        nextOfferIdr: agreedFee,
        nextStatus: "PENDING_APPROVAL",
        reply: {
          id: replyId,
          sender: "ai",
          timestamp,
          text: `Terima kasih ${creatorHandle}. Kesepakatan ${formatIdr(agreedFee)} telah dikunci dan dikirim ke pihak Brand untuk persetujuan final sebelum kontrak PDF terbit.`,
          offerCard: {
            title: "Menunggu Otorisasi Brand",
            publicFeeIdr: agreedFee,
            projectedCpeIdr: agreedCpe,
            tradeOffLabel: shortTradeOff,
            statusLabel: "Menunggu Brand",
          },
        },
      };
    }
  }

  if (parsedOffer !== null) {
    const candidateCpe = computeProjectedCpe(parsedOffer, estimatedViews, engagementRate, tradeOffs);
    if (parsedOffer <= 1_950_000 || candidateCpe <= targetCpeMaxIdr) {
      return {
        nextOfferIdr: parsedOffer,
        reply: {
          id: replyId,
          sender: "ai",
          timestamp,
          text: `Tarif ${formatIdr(parsedOffer)} masuk dalam target efisiensi kampanye. Penawaran siap diteruskan ke manajer Brand untuk persetujuan kontrak.`,
          offerCard: {
            title: "Penawaran Diselaraskan",
            publicFeeIdr: parsedOffer,
            projectedCpeIdr: candidateCpe,
            tradeOffLabel: shortTradeOff,
            statusLabel: "Sesuai Target",
          },
        },
      };
    }

    const counterFee = 1_950_000;
    const counterCpe = computeProjectedCpe(counterFee, estimatedViews, engagementRate, tradeOffs);
    return {
      nextOfferIdr: counterFee,
      reply: {
        id: replyId,
        sender: "ai",
        timestamp,
        text: `Tarif ${formatIdr(parsedOffer)} melampaui target efisiensi (${formatIdr(targetCpeMaxIdr)}/eng.). Sebagai jalan tengah, kami ajukan ${formatIdr(counterFee)} disertai tambahan hak guna konten atau whitelisting.`,
        offerCard: {
          title: "Penawaran Balik",
          publicFeeIdr: counterFee,
          projectedCpeIdr: counterCpe,
          tradeOffLabel: shortTradeOff ?? "Opsi Trade-Off Tersedia",
          statusLabel: "Penyesuaian",
        },
      },
    };
  }

  if (
    lower.includes("trade-off") ||
    lower.includes("trade off") ||
    lower.includes("ads") ||
    lower.includes("whitelisting") ||
    lower.includes("hak guna")
  ) {
    return {
      reply: {
        id: replyId,
        sender: "ai",
        timestamp,
        text: "Anda dapat mengaktifkan kompensasi non-tunai seperti Paid Ads Whitelisting 30 Hari atau Hak Guna Konten Organik 60 Hari di tab Trade-Off pada panel kanan untuk meningkatkan kelayakan deal tanpa memotong bayaran tunai.",
        offerCard: {
          title: "Opsi Nilai Tambah",
          publicFeeIdr: currentOfferIdr,
          projectedCpeIdr,
          tradeOffLabel: shortTradeOff ?? "Siap Diaktifkan",
          statusLabel: isWithinTarget ? "Sesuai Target" : "Perlu Penyesuaian",
        },
      },
    };
  }

  if (
    lower.includes("deliverable") ||
    lower.includes("revisi") ||
    lower.includes("story") ||
    lower.includes("tiktok")
  ) {
    return {
      reply: {
        id: replyId,
        sender: "ai",
        timestamp,
        text: "Deliverable aktif mencakup 1x TikTok Video (45 hingga 60 detik), 2x Instagram Story, dan 1x Revisi Minor. Beri tahu komponen mana yang ingin Anda sesuaikan.",
      },
    };
  }

  return {
    reply: {
      id: replyId,
      sender: "ai",
      timestamp,
      text: `Catatan diterima. Tawaran aktif saat ini berada di ${formatIdr(currentOfferIdr)}. Anda bisa mengajukan angka baru, menyesuaikan deliverable, atau menyetujui ringkasan di panel kanan.`,
    },
  };
}

export function KreatorPortalClient({ token }: KreatorPortalClientProps) {
  const session = KREATOR_MOCK_SESSION;
  const displayToken = token.trim() || "demo";

  const [status, setStatus] = useState<ContractStatus>(session.status);
  const [activeTab, setActiveTab] = useState<DealTabId>("ringkasan");
  const [messages, setMessages] = useState<KreatorChatMessage[]>(session.messages);
  const [currentOfferIdr, setCurrentOfferIdr] = useState<number>(session.currentOfferIdr);
  const [tradeOffs, setTradeOffs] = useState<KreatorTradeOffOption[]>(session.tradeOffOptions);
  const [draftMessage, setDraftMessage] = useState<string>("");
  const [formError, setFormError] = useState<string>("");
  const [isReplying, setIsReplying] = useState<boolean>(false);

  const [magicPopoverOpen, setMagicPopoverOpen] = useState<boolean>(false);
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [mobileDealOpen, setMobileDealOpen] = useState<boolean>(false);

  const msgSeqRef = useRef<number>(0);
  const replyTimerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);
  const magicTriggerRef = useRef<HTMLButtonElement | null>(null);
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);

  const activeTradeOffLabels = useMemo(
    () => tradeOffs.filter((item) => item.enabled).map((item) => item.title),
    [tradeOffs]
  );

  const projectedCpeIdr = useMemo(() => {
    if (
      currentOfferIdr === session.currentOfferIdr &&
      tradeOffs.every((t, idx) => t.enabled === session.tradeOffOptions[idx]?.enabled)
    ) {
      return session.baseProjectedCpeIdr;
    }
    return computeProjectedCpe(
      currentOfferIdr,
      session.estimatedViews,
      session.engagementRate,
      tradeOffs
    );
  }, [
    currentOfferIdr,
    session.baseProjectedCpeIdr,
    session.currentOfferIdr,
    session.engagementRate,
    session.estimatedViews,
    session.tradeOffOptions,
    tradeOffs,
  ]);

  const isWithinTarget = projectedCpeIdr <= session.targetCpeMaxIdr;
  const efficiencyPercent = Math.min(
    100,
    Math.max(12, Math.round((projectedCpeIdr / session.targetCpeMaxIdr) * 100))
  );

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
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (helpOpen) {
        setHelpOpen(false);
        helpTriggerRef.current?.focus();
      } else if (mobileDealOpen) {
        setMobileDealOpen(false);
        mobileDrawerTriggerRef.current?.focus();
      } else if (magicPopoverOpen) {
        setMagicPopoverOpen(false);
        magicTriggerRef.current?.focus();
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        magicPopoverOpen &&
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(event.target as Node)
      ) {
        setMagicPopoverOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [helpOpen, magicPopoverOpen, mobileDealOpen]);

  function clearPendingReply() {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setIsReplying(false);
  }

  function handleResetDemo() {
    clearPendingReply();
    setStatus(session.status);
    setMessages(session.messages);
    setCurrentOfferIdr(session.currentOfferIdr);
    setTradeOffs(session.tradeOffOptions);
    setDraftMessage("");
    setFormError("");
    setActiveTab("ringkasan");
    setMagicPopoverOpen(false);
  }

  function handleSwitchStatus(nextStatus: ContractStatus) {
    clearPendingReply();
    setStatus(nextStatus);
    setMagicPopoverOpen(false);
  }

  function sendCreatorMessage(rawText: string) {
    const cleanText = rawText.trim();
    if (!cleanText) {
      setFormError("Mohon tulis pesan atau nominal penawaran terlebih dahulu.");
      return;
    }
    if (status !== "NEGOTIATING" || isReplying) return;

    setFormError("");
    msgSeqRef.current += 1;
    const userMsg: KreatorChatMessage = {
      id: `msg-kr-${msgSeqRef.current}`,
      sender: "kreator",
      timestamp: getCurrentWibTime(),
      text: cleanText,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraftMessage("");
    setIsReplying(true);

    replyTimerRef.current = window.setTimeout(() => {
      msgSeqRef.current += 1;
      const outcome = buildContextualReply(cleanText, {
        replyId: `msg-ai-${msgSeqRef.current}`,
        timestamp: getCurrentWibTime(),
        creatorHandle: session.creatorHandle,
        estimatedViews: session.estimatedViews,
        engagementRate: session.engagementRate,
        targetCpeMaxIdr: session.targetCpeMaxIdr,
        currentOfferIdr,
        projectedCpeIdr,
        isWithinTarget,
        tradeOffs,
        activeTradeOffLabels,
      });
      if (typeof outcome.nextOfferIdr === "number") {
        setCurrentOfferIdr(outcome.nextOfferIdr);
      }
      if (outcome.nextStatus) {
        setStatus(outcome.nextStatus);
      }
      setMessages((prev) => [...prev, outcome.reply]);
      setIsReplying(false);
      replyTimerRef.current = null;
    }, 650);
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCreatorMessage(draftMessage);
  }

  function handleToggleTradeOff(id: string) {
    setTradeOffs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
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
    if (event.key === "ArrowLeft") nextIdx = (idx - 1 + order.length) % order.length;
    if (nextIdx === null) return;

    event.preventDefault();
    const targetTab = order[nextIdx];
    setActiveTab(targetTab);
    document.getElementById(`${scopePrefix}-tab-${targetTab}`)?.focus();
  }

  function handleRequestCampaignManager() {
    setHelpOpen(false);
    clearPendingReply();
    setStatus("ESCALATED");
    msgSeqRef.current += 1;
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-sys-esc-${msgSeqRef.current}`,
        sender: "system",
        timestamp: getCurrentWibTime(),
        text: "Sesi diteruskan ke Manajer Kampanye Brand atas permintaan kreator",
      },
    ]);
  }

  function handlePrintContract() {
    window.print();
  }

  function renderDealCardContent(scopePrefix: "desktop" | "mobile") {
    if (status === "AGREED") {
      const agreed = session.agreedContract;
      const clauseList =
        activeTradeOffLabels.length > 0
          ? activeTradeOffLabels
          : ["Tanpa kompensasi non-tunai tambahan"];

      return (
        <div className="flex flex-col h-full min-h-0">
          <div className="px-5 py-4 border-b border-[#F1F3F7] flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Kontrak PDF</h2>
              <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
                Kode {agreed.contractCode}
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[#047857]">Disepakati</span>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <div className="pb-4 border-b border-[#F1F3F7]">
              <p className="text-[12px] text-[#526075]">Nilai Kontrak Final</p>
              <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                {formatIdr(currentOfferIdr)}
              </p>
              <p className="text-[12.5px] text-[#526075] mt-1 tabular-nums">
                Proyeksi CPE {formatIdr(projectedCpeIdr)} per interaksi, estimasi{" "}
                {formatNumberId(agreed.estimatedViews)} tayangan
              </p>
            </div>

            <div className="pb-4 border-b border-[#F1F3F7]">
              <h3 className="text-[13px] font-semibold text-[#0F172A] mb-2.5">
                Deliverable Disepakati
              </h3>
              <ul className="space-y-2">
                {agreed.deliverables.map((item) => (
                  <li key={item.id} className="text-[13px] text-[#0F172A] flex items-baseline gap-2">
                    <span className="font-semibold text-[#5B21B6] tabular-nums shrink-0">
                      {item.quantity}
                    </span>
                    <div>
                      <p className="font-medium">{item.label}</p>
                      <p className="text-[12px] text-[#526075]">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pb-4 border-b border-[#F1F3F7]">
              <h3 className="text-[13px] font-semibold text-[#0F172A] mb-2">
                Klausul Nilai Tambah
              </h3>
              <ul className="space-y-1.5">
                {clauseList.map((clause) => (
                  <li key={clause} className="text-[13px] text-[#334155]">
                    {clause}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-1 text-[12px] text-[#526075]">
              <p className="font-medium text-[#0F172A]">Status Verifikasi: {agreed.auditCertificateStatus}</p>
              <p>Disetujui oleh {agreed.approvedBy}</p>
              <p className="tabular-nums">Diperbarui {agreed.approvedAt}</p>
              <p className="tabular-nums text-[11.5px] pt-1">{agreed.auditHash}</p>
            </div>
          </div>

          <div className="px-5 py-4 border-t border-[#F1F3F7] shrink-0">
            <button
              type="button"
              onClick={handlePrintContract}
              className="w-full min-h-[44px] rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] active:bg-[#4C1D95] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Cetak atau Simpan Kontrak PDF</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full min-h-0">
        <div
          role="tablist"
          aria-label="Informasi penawaran"
          className="px-5 border-b border-[#EAECEF] flex items-center gap-6 shrink-0"
        >
          {(
            [
              { id: "ringkasan", label: "Ringkasan" },
              { id: "rincian", label: "Rincian Deal" },
              { id: "tradeoff", label: "Trade-Off" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`${scopePrefix}-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`${scopePrefix}-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, tab.id, scopePrefix)}
                className={`min-h-[44px] py-3 text-[13px] border-b-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
                  selected
                    ? "border-[#6D28D9] text-[#0F172A] font-semibold"
                    : "border-transparent text-[#526075] hover:text-[#0F172A] font-medium"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeTab === "ringkasan" && (
            <div
              id={`${scopePrefix}-panel-ringkasan`}
              role="tabpanel"
              aria-labelledby={`${scopePrefix}-tab-ringkasan`}
              className="space-y-4"
            >
              <div className="pb-4 border-b border-[#F1F3F7]">
                <h2 className="text-[13px] font-semibold text-[#0F172A] mb-1.5">
                  Brief Singkat
                </h2>
                <p className="text-[13px] leading-relaxed text-[#334155]">
                  {session.briefSummary}
                </p>
                <p className="text-[12px] text-[#526075] mt-2">
                  {session.platformSummary}, tayang {session.publishWindow.toLowerCase()}
                </p>
              </div>

              <div className="pb-4 border-b border-[#F1F3F7]">
                <h2 className="text-[13px] font-semibold text-[#0F172A] mb-3">
                  Daftar Deliverable
                </h2>
                <ul className="space-y-3">
                  {session.deliverables.map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5">
                      <span className="mt-0.5 text-[#5B21B6] shrink-0" aria-hidden="true">
                        {item.icon === "video" && <Video className="w-4 h-4" />}
                        {item.icon === "image" && <ImageIcon className="w-4 h-4" />}
                        {item.icon === "check" && <Check className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#0F172A]">{item.title}</p>
                        <p className="text-[12px] text-[#526075] mt-0.5">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <div>
                  <p className="text-[12px] text-[#526075]">Posisi Tawaran Aktif</p>
                  <p className="text-[12px] text-[#5B21B6] font-medium mt-0.5">
                    {activeTradeOffLabels.length > 0
                      ? `${activeTradeOffLabels.length} opsi non-tunai aktif`
                      : "Tanpa tambahan non-tunai"}
                  </p>
                </div>
                <p className="text-[16px] font-bold text-[#0F172A] tabular-nums shrink-0">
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
              className="space-y-4"
            >
              <div className="pb-4 border-b border-[#F1F3F7]">
                <p className="text-[12px] text-[#526075]">Nominal Tawaran Aktif</p>
                <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                  {formatIdr(currentOfferIdr)}
                </p>
                <p className="text-[12px] text-[#526075] mt-1 tabular-nums">
                  Tawaran awal pembuka {formatIdr(session.initialOfferIdr)}
                </p>
              </div>

              <div className="pb-4 border-b border-[#F1F3F7]">
                <h2 className="text-[13px] font-semibold text-[#0F172A] mb-3">
                  Estimasi Metrik dan Efisiensi
                </h2>
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#526075]">Estimasi Tayangan</dt>
                    <dd className="font-semibold text-[#0F172A] tabular-nums">
                      {formatNumberId(session.estimatedViews)} views
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#526075]">Engagement Rate</dt>
                    <dd className="font-semibold text-[#0F172A] tabular-nums">
                      {session.engagementRate.toLocaleString("id-ID")}%
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#526075]">Proyeksi Biaya per Interaksi</dt>
                    <dd className="font-semibold text-[#0F172A] tabular-nums">
                      {formatIdr(projectedCpeIdr)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#526075]">Acuan Efisiensi Kampanye</dt>
                    <dd className="font-medium text-[#334155] tabular-nums">
                      Maksimal {formatIdr(session.targetCpeMaxIdr)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-medium text-[#0F172A]">Posisi Efisiensi</span>
                  <span
                    className={`font-semibold ${
                      isWithinTarget ? "text-[#047857]" : "text-[#B45309]"
                    }`}
                  >
                    {isWithinTarget ? "Sesuai target kampanye" : "Melewati acuan target"}
                  </span>
                </div>
                <div
                  className="h-2 w-full rounded-full bg-[#EEF2F6] overflow-hidden"
                  role="progressbar"
                  aria-label="Indikator posisi efisiensi tawaran terhadap acuan target"
                  aria-valuenow={efficiencyPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      isWithinTarget ? "bg-[#10B981]" : "bg-[#F59E0B]"
                    }`}
                    style={{ width: `${efficiencyPercent}%` }}
                  />
                </div>
                <p className="text-[12px] text-[#526075] leading-relaxed">
                  {isWithinTarget
                    ? "Nilai ini berada dalam rentang efisiensi yang aman untuk diajukan ke tahap persetujuan Brand."
                    : "Aktifkan opsi non-tunai di tab Trade-Off untuk membantu menurunkan biaya per interaksi."}
                </p>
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
                Pilih nilai tambah non-tunai untuk memperbesar peluang persetujuan tanpa memotong
                tarif tunai Anda.
              </p>

              <div className="divide-y divide-[#F1F3F7]">
                {tradeOffs.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="switch"
                    aria-checked={option.enabled}
                    onClick={() => handleToggleTradeOff(option.id)}
                    className="w-full py-3.5 first:pt-1 flex items-start justify-between gap-4 text-left hover:bg-[#FAF9FF]/70 transition-colors rounded-lg px-1.5 -mx-1.5 min-h-[44px]"
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-[#0F172A]">{option.title}</p>
                      <p className="text-[12px] text-[#526075] leading-relaxed mt-0.5">
                        {option.description}
                      </p>
                      <p className="text-[12px] font-medium text-[#5B21B6] mt-1">
                        {option.impactLabel}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors p-0.5 ${
                        option.enabled
                          ? "bg-[#6D28D9] border-[#6D28D9] justify-end"
                          : "bg-[#E2E8F0] border-[#78859A] justify-start"
                      }`}
                    >
                      <span className="h-4.5 w-4.5 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-[#F1F3F7] flex items-center justify-between gap-4 text-[13px]">
                <span className="text-[#526075]">Proyeksi CPE saat ini</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatIdr(projectedCpeIdr)} / interaksi
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F7F8FB] text-[#0F172A]">
      {/* Topbar ramping 1 baris */}
      <header className="sticky top-0 z-30 h-14 shrink-0 bg-[#0E0B18] border-b border-white/10 text-white print:hidden">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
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
                priority
                className="h-7 w-auto object-contain shrink-0"
              />
              <span className="text-[15px] font-semibold tracking-tight text-white">
                Limetra
              </span>
            </Link>

            <span className="hidden sm:block h-4 w-px bg-white/15 shrink-0" aria-hidden="true" />

            <div className="hidden sm:flex items-center gap-2 text-[13px] min-w-0">
              <span className="font-medium text-[#E2E8F0] truncate">
                {session.campaignName}
              </span>
              <span className="text-[#94A3B8] shrink-0">{session.creatorHandle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <span
              className={`hidden md:inline-block text-[12px] font-semibold tracking-wide ${STATUS_COLOR_ON_DARK[status]}`}
            >
              {status}
            </span>

            <button
              ref={helpTriggerRef}
              type="button"
              onClick={() => {
                setMagicPopoverOpen(false);
                setMobileDealOpen(false);
                setHelpOpen(true);
              }}
              className="min-h-[44px] px-1.5 inline-flex items-center text-[13px] font-medium text-[#CBD5E1] hover:text-white transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
            >
              Bantuan
            </button>

            <div ref={popoverContainerRef} className="relative">
              <button
                ref={magicTriggerRef}
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  setMobileDealOpen(false);
                  setMagicPopoverOpen((prev) => !prev);
                }}
                aria-expanded={magicPopoverOpen}
                aria-haspopup="dialog"
                className="min-h-[44px] my-1 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#E2E8F0] hover:text-white transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
              >
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 px-2.5 sm:px-3 py-1.5">
                  <span className="sm:hidden">Magic Link</span>
                  <span className="hidden sm:inline">Magic Link ({displayToken})</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#CBD5E1]" aria-hidden="true" />
                </span>
              </button>

              {magicPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="Pengaturan pratinjau Magic Link"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 w-72 rounded-xl bg-white border border-[#E2E8F0] shadow-lg p-3 text-[#0F172A]"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#F1F3F7]">
                    <p className="text-[12px] font-semibold text-[#526075]">
                      Pratinjau Status Kontrak
                    </p>
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#5B21B6] hover:text-[#4C1D95] min-h-[32px] px-1.5 rounded"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    {PREVIEW_STATUS_OPTIONS.map((opt) => {
                      const active = status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSwitchStatus(opt.value)}
                          className={`w-full min-h-[44px] rounded-lg px-2.5 py-2 text-left flex items-start justify-between gap-2 transition-colors ${
                            active
                              ? "bg-[#F5F3FF] text-[#5B21B6]"
                              : "hover:bg-[#F8FAFC] text-[#0F172A]"
                          }`}
                        >
                          <div>
                            <p className="text-[12.5px] font-semibold">{opt.label}</p>
                            <p className="text-[11.5px] text-[#526075] mt-0.5">{opt.hint}</p>
                          </div>
                          {active && (
                            <Check className="w-4 h-4 text-[#6D28D9] mt-0.5 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Workspace Split-Screen Utama */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col min-h-0 lg:overflow-hidden print:hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.63fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] gap-6 flex-1 min-h-0">
          {/* Kolom Kiri: Ruang Chat Minimalis */}
          <section
            aria-label="Ruang negosiasi kampanye"
            className="bg-white border border-[#EAECEF] rounded-2xl flex flex-col min-h-[72dvh] lg:min-h-0 lg:h-full overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#F1F3F7] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h1 className="text-[15px] font-semibold text-[#0F172A]">
                  Negosiasi Kampanye
                </h1>
                <div className="sm:hidden flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] mt-0.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#047857]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                    <span>Online</span>
                  </span>
                  <span className="text-[#526075]">
                    {session.creatorHandle} ({status})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-medium text-[#047857]">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                  <span>Online</span>
                </span>

                <button
                  ref={mobileDrawerTriggerRef}
                  type="button"
                  onClick={() => {
                    setMagicPopoverOpen(false);
                    setHelpOpen(false);
                    setMobileDealOpen(true);
                  }}
                  className="lg:hidden min-h-[44px] px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F5F3FF] text-[12.5px] font-medium text-[#0F172A] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {status === "AGREED" ? (
                    <>
                      <FileText className="w-4 h-4 text-[#6D28D9]" aria-hidden="true" />
                      <span>Kontrak PDF</span>
                    </>
                  ) : (
                    <>
                      <SlidersHorizontal className="w-4 h-4 text-[#6D28D9]" aria-hidden="true" />
                      <span>Detail Deal</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              ref={chatScrollRef}
              className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4"
            >
              {messages.map((msg) => {
                if (msg.sender === "system") {
                  return (
                    <div key={msg.id} className="flex justify-center py-1">
                      <span className="text-[11.5px] text-[#526075] text-center tabular-nums">
                        {msg.text}, {msg.timestamp}
                      </span>
                    </div>
                  );
                }

                if (msg.sender === "kreator") {
                  return (
                    <div key={msg.id} className="flex flex-col items-end gap-1">
                      <div className="max-w-[85%] sm:max-w-[78%] rounded-2xl rounded-br-sm bg-[#1E1035] text-white px-4 py-3 text-[13.5px] leading-relaxed">
                        <p>{msg.text}</p>
                      </div>
                      <span className="pr-1 text-[11px] text-[#526075] tabular-nums">
                        {session.creatorHandle}, {msg.timestamp}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex flex-col items-start gap-1">
                    <div className="max-w-[88%] sm:max-w-[84%] rounded-2xl rounded-bl-sm bg-[#F5F7FA] px-4 py-3 text-[13.5px] leading-relaxed text-[#0F172A]">
                      <p>{msg.text}</p>

                      {msg.offerCard && (
                        <div className="mt-2.5 border-l-2 border-[#6D28D9] bg-[#FAF9FF] px-3 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px]">
                          <span className="font-semibold text-[#0F172A] tabular-nums">
                            {formatIdr(msg.offerCard.publicFeeIdr)}
                            {msg.offerCard.tradeOffLabel
                              ? ` (${msg.offerCard.tradeOffLabel})`
                              : ""}
                          </span>
                          <span className="font-medium text-[#5B21B6] tabular-nums">
                            CPE {formatIdr(msg.offerCard.projectedCpeIdr)}
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="pl-1 text-[11px] text-[#526075] tabular-nums">
                      Asisten Limetra, {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {isReplying && (
                <div className="flex items-start" role="status" aria-live="polite">
                  <div className="rounded-2xl rounded-bl-sm bg-[#F5F7FA] px-4 py-2.5 text-[13px] text-[#526075]">
                    Sedang membalas...
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-[#F1F3F7] px-4 sm:px-5 py-3.5 bg-white shrink-0 space-y-2.5">
              {status === "AGREED" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                  <div className="flex items-center gap-2 text-[13px] text-[#047857] font-medium">
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Kesepakatan telah disahkan. Sesi selesai dan Kontrak PDF siap ditinjau di
                      panel kanan.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileDealOpen(true)}
                    className="lg:hidden min-h-[44px] px-3.5 rounded-lg bg-[#6D28D9] text-white text-[12.5px] font-semibold"
                  >
                    Buka Kontrak PDF
                  </button>
                </div>
              ) : status === "PENDING_APPROVAL" ? (
                <div className="flex items-center gap-2 text-[13px] text-[#B45309] font-medium py-1">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Penawaran sedang menunggu persetujuan akhir pihak Brand sebelum kontrak
                    diterbitkan.
                  </span>
                </div>
              ) : status === "ESCALATED" ? (
                <div className="flex items-center gap-2 text-[13px] text-[#BE123C] font-medium py-1">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Sesi dialihkan ke Manajer Kampanye Brand untuk tinjauan langsung.
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {session.quickReplies.map((reply) => (
                      <button
                        key={reply}
                        type="button"
                        disabled={isReplying}
                        onClick={() => sendCreatorMessage(reply)}
                        className="min-h-[44px] lg:min-h-[34px] px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#5B21B6] text-[12.5px] font-medium text-[#334155] transition-colors disabled:opacity-50"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleFormSubmit} className="space-y-1.5" noValidate>
                    <div className="flex items-center gap-2.5">
                      <label htmlFor="creator-chat-input" className="sr-only">
                        Tulis pesan atau ajukan tarif negosiasi
                      </label>
                      <input
                        id="creator-chat-input"
                        type="text"
                        value={draftMessage}
                        onChange={(e) => {
                          setDraftMessage(e.target.value);
                          if (formError) setFormError("");
                        }}
                        placeholder="Tulis pesan atau nominal tarif (mis. Rp 2.000.000)..."
                        disabled={isReplying}
                        aria-invalid={Boolean(formError)}
                        aria-describedby={formError ? "creator-chat-error" : undefined}
                        className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#78859A] bg-white px-3.5 py-2 text-[13.5px] text-[#0F172A] placeholder:text-[#526075] focus:outline-none focus:border-[#6D28D9] focus-visible:ring-2 focus-visible:ring-[#6D28D9]/20 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={isReplying}
                        className="min-h-[44px] px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] active:bg-[#4C1D95] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 shrink-0 transition-colors disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Kirim</span>
                      </button>
                    </div>
                    {formError && (
                      <p id="creator-chat-error" role="alert" className="text-[12px] text-[#BE123C]">
                        {formError}
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>
          </section>

          {/* Kolom Kanan: 1 Kartu Putih Tunggal (Desktop) */}
          <aside
            aria-label="Panel detail kesepakatan"
            className="hidden lg:flex flex-col bg-white border border-[#EAECEF] rounded-2xl overflow-hidden h-full min-h-0"
          >
            {renderDealCardContent("desktop")}
          </aside>
        </div>
      </main>

      {/* Drawer Panel Deal untuk Layar Mobile */}
      {mobileDealOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-[#0E0B18]/50 print:hidden"
          onClick={() => setMobileDealOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={status === "AGREED" ? "Kontrak PDF" : "Detail kesepakatan"}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white flex flex-col shadow-xl"
          >
            <div className="px-4 py-3 border-b border-[#EAECEF] flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#0F172A]">
                {status === "AGREED" ? "Pratinjau Kontrak" : "Detail Kesepakatan"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileDealOpen(false);
                  mobileDrawerTriggerRef.current?.focus();
                }}
                aria-label="Tutup panel detail"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col">{renderDealCardContent("mobile")}</div>
          </div>
        </div>
      )}

      {/* Dialog Bantuan */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0B18]/50 p-4 print:hidden"
          onClick={() => setHelpOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="creator-help-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-xl space-y-4 text-[#0F172A]"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="creator-help-title" className="text-[16px] font-semibold">
                Panduan Portal Kreator
              </h2>
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  helpTriggerRef.current?.focus();
                }}
                aria-label="Tutup panduan"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-[13px] leading-relaxed text-[#334155]">
              <p>
                Penawaran disusun berdasarkan estimasi tayangan publik dan acuan efisiensi
                kampanye sehingga posisi negosiasi Anda tetap adil dan transparan.
              </p>
              <p>
                Anda dapat mengaktifkan kompensasi non-tunai di tab Trade-Off untuk meningkatkan
                peluang persetujuan tanpa menurunkan bayaran tunai.
              </p>
              <p>
                Kontrak final baru terbit setelah disahkan oleh Manajer Kampanye pihak Brand.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleRequestCampaignManager}
                className="min-h-[44px] px-4 rounded-xl border border-[#78859A] bg-white hover:bg-[#F8FAFC] text-[13px] font-medium text-[#0F172A]"
              >
                Hubungi Manajer Brand
              </button>
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  helpTriggerRef.current?.focus();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-[13px] font-semibold text-white"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lembar Cetak Kontrak saat tombol Cetak / Simpan PDF diklik */}
      <section aria-label="Dokumen kontrak siap cetak" className="hidden print:block p-8 text-[#0F172A]">
        <div className="border-b border-[#E2E8F0] pb-4 mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-[20px] font-bold">Perjanjian Kerja Sama Kreator</h2>
            <p className="text-[13px] text-[#526075] mt-1">
              {session.agreedContract.contractCode} - {session.campaignName} ({session.creatorHandle})
            </p>
          </div>
          <p className="text-[13px] font-semibold">Status: {status}</p>
        </div>

        <div className="space-y-4 text-[13px]">
          <p>
            <strong>Kompensasi Tunai Final:</strong>{" "}
            <span className="tabular-nums">{formatIdr(currentOfferIdr)}</span>
          </p>
          <p>
            <strong>Proyeksi CPE:</strong>{" "}
            <span className="tabular-nums">{formatIdr(projectedCpeIdr)}</span>
          </p>
          <div>
            <p className="font-semibold mb-1">Deliverable:</p>
            <ul className="list-disc pl-5 space-y-1">
              {session.agreedContract.deliverables.map((d) => (
                <li key={d.id}>
                  {d.quantity} {d.label} ({d.detail})
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-1">Klausul Non-Tunai:</p>
            <p>
              {activeTradeOffLabels.length > 0
                ? activeTradeOffLabels.join(", ")
                : "Tanpa tambahan non-tunai"}
            </p>
          </div>
          <p className="pt-4 text-[12px] text-[#526075]">
            Terverifikasi oleh {session.agreedContract.approvedBy} pada{" "}
            {session.agreedContract.approvedAt} ({session.agreedContract.auditHash})
          </p>
        </div>
      </section>
    </div>
  );
}
