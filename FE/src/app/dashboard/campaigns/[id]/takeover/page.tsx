"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Send, UserCheck } from "lucide-react";
import { formatIdr, type ContractStatus } from "@/lib/mock/types";
import { StatusPill } from "@/components/portal/StatusPill";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

interface TakeoverMessage {
  id: string;
  sender: "kreator" | "ai" | "brand";
  text: string;
  time: string;
}

interface TakeoverSessionItem {
  id: string;
  sessionName: string;
  status: ContractStatus;
  offerIdr: number;
  projectedCpeIdr: number;
  manualControl: boolean;
  messages: TakeoverMessage[];
}

const INITIAL_TAKEOVER_SESSIONS: TakeoverSessionItem[] = [
  {
    id: "ses-05",
    sessionName: "@kreator / Sesi 04",
    status: "ESCALATED",
    offerIdr: 2450000,
    projectedCpeIdr: 590,
    manualControl: true,
    messages: [
      {
        id: "t-1",
        sender: "kreator",
        text: "Rate minimum saya tetap di Rp 2.450.000 untuk 1x TikTok Video dan 2x IG Story tanpa tambahan whitelisting.",
        time: "09:12 WIB",
      },
      {
        id: "t-2",
        sender: "ai",
        text: "Tarif tersebut melampaui batas efisiensi target CPE kampanye. Sesi dihentikan otomatis dan dialihkan ke Brand Manager.",
        time: "09:15 WIB",
      },
    ],
  },
  {
    id: "ses-01",
    sessionName: "@kreator / Sesi 01",
    status: "PENDING_APPROVAL",
    offerIdr: 1950000,
    projectedCpeIdr: 494,
    manualControl: false,
    messages: [
      {
        id: "t-3",
        sender: "kreator",
        text: "Baik, saya setuju di Rp 1.950.000 dengan tambahan Paid Ads Whitelisting 30 Hari.",
        time: "14:20 WIB",
      },
      {
        id: "t-4",
        sender: "ai",
        text: "Kesepakatan tercatat di Rp 1.950.000 (CPE Rp 494) dan sedang menunggu otorisasi manual Brand Manager.",
        time: "14:21 WIB",
      },
    ],
  },
  {
    id: "ses-02",
    sessionName: "@kreator / Sesi 02",
    status: "NEGOTIATING",
    offerIdr: 1850000,
    projectedCpeIdr: 488,
    manualControl: false,
    messages: [
      {
        id: "t-5",
        sender: "ai",
        text: "Halo @kreator. Penawaran awal untuk Campaign Aktif adalah Rp 1.850.000 dengan target tayang 14 hari pasca-approval.",
        time: "10:40 WIB",
      },
      {
        id: "t-6",
        sender: "kreator",
        text: "Apakah bisa ditambah opsi revisi menjadi maksimal 1x minor saja dan fleksibel jadwal upload?",
        time: "10:44 WIB",
      },
    ],
  },
];

function nowWib(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm} WIB`;
}

export default function BrandTakeoverPage() {
  const { searchQuery, setManualTakeoverActive } = useBrandPortal();
  const [items, setItems] = useState<TakeoverSessionItem[]>(
    INITIAL_TAKEOVER_SESSIONS
  );
  const [selectedId, setSelectedId] = useState<string>(
    INITIAL_TAKEOVER_SESSIONS[0].id
  );
  const [draft, setDraft] = useState("");
  const [formError, setFormError] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  const msgSeqRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (!normalized) return true;
    return (
      item.sessionName.toLowerCase().includes(normalized) ||
      item.status.toLowerCase().includes(normalized) ||
      (item.manualControl ? "diambil alih manual" : "ai aktif").includes(
        normalized
      )
    );
  });

  const activeSession =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    const anyManual = items.some((i) => i.manualControl);
    setManualTakeoverActive(anyManual);
  }, [items, setManualTakeoverActive]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function scrollChatToBottom() {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  function handleToggleControl(id: string) {
    setFormError("");
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextManual = !item.manualControl;
        return {
          ...item,
          manualControl: nextManual,
          status: nextManual ? "ESCALATED" : "NEGOTIATING",
        };
      })
    );
  }

  function handleSendManualReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeSession || !activeSession.manualControl) return;
    const clean = draft.trim();
    if (!clean) {
      setFormError("Tulis pesan intervensi untuk kreator terlebih dahulu.");
      return;
    }
    setFormError("");
    const targetId = activeSession.id;
    msgSeqRef.current += 1;
    const brandMsg: TakeoverMessage = {
      id: `bm-${msgSeqRef.current}`,
      sender: "brand",
      text: clean,
      time: nowWib(),
    };

    setItems((prev) =>
      prev.map((item) =>
        item.id === targetId
          ? { ...item, messages: [...item.messages, brandMsg] }
          : item
      )
    );
    setDraft("");
    setIsReplying(true);
    window.setTimeout(scrollChatToBottom, 50);

    timerRef.current = window.setTimeout(() => {
      msgSeqRef.current += 1;
      const kreatorReply: TakeoverMessage = {
        id: `kr-${msgSeqRef.current}`,
        sender: "kreator",
        text: "Baik, terima kasih atas penjelasannya dari tim Brand. Saya siap lanjut ke rincian penawaran tersebut.",
        time: nowWib(),
      };
      setItems((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? { ...item, messages: [...item.messages, kreatorReply] }
            : item
        )
      );
      setIsReplying(false);
      timerRef.current = null;
      window.setTimeout(scrollChatToBottom, 50);
    }, 650);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Takeover Sesi Manual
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
              {items.filter((i) => i.manualControl).length} sesi dalam kendali manual
            </p>
          </div>

          <div className="divide-y divide-[#F1F3F7] flex-1">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#526075]">
                Tidak ada sesi yang cocok dengan pencarian.
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = activeSession?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setFormError("");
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
                          item.manualControl
                            ? "text-[#B45309]"
                            : "text-[#047857]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.manualControl
                              ? "bg-[#D97706]"
                              : "bg-[#10B981]"
                          }`}
                          aria-hidden="true"
                        />
                        {item.manualControl ? "Diambil Alih Manual" : "AI Aktif"}
                      </span>
                      <span className="font-semibold text-[#111827] tabular-nums">
                        {formatIdr(item.offerIdr)}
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
            <div className="flex-1 flex items-center justify-center p-10 text-[13px] text-[#526075]">
              Pilih salah satu sesi di sebelah kiri untuk membuka ruang intervensi.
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
                    Tawaran terakhir {formatIdr(activeSession.offerIdr)}, proyeksi
                    CPE {formatIdr(activeSession.projectedCpeIdr)} / eng.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleControl(activeSession.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] px-4 text-[12.5px] font-semibold transition-colors ${
                    activeSession.manualControl
                      ? "border border-[#CBD5E1] bg-white text-[#111827] hover:bg-[#F8FAFC]"
                      : "bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                  }`}
                >
                  {activeSession.manualControl ? (
                    <>
                      <Bot className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Kembalikan ke AI</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Ambil Alih Sesi</span>
                    </>
                  )}
                </button>
              </div>

              <div
                className={`px-5 py-2.5 border-b border-[#F1F3F7] text-[12px] flex items-center justify-between gap-2 shrink-0 ${
                  activeSession.manualControl
                    ? "bg-[#FEF9EC] text-[#B45309]"
                    : "bg-[#F8FAFC] text-[#475569]"
                }`}
              >
                <span className="font-medium">
                  {activeSession.manualControl
                    ? "Kendali Manual Aktif: Balasan otomatis AI dijeda. Pesan Anda dikirim langsung sebagai Brand Manager."
                    : "Mode AI Aktif: Klik Ambil Alih Sesi di kanan atas untuk membalas kreator secara manual."}
                </span>
              </div>

              <div
                ref={chatScrollRef}
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4 max-h-[380px]"
              >
                {activeSession.messages.map((msg) => {
                  const isRight = msg.sender !== "kreator";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1 ${
                        isRight ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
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
                            : "@kreator"}
                        , {msg.time}
                      </span>
                    </div>
                  );
                })}

                {isReplying ? (
                  <div className="flex items-start" role="status" aria-live="polite">
                    <div className="rounded-2xl rounded-bl-sm bg-[#F5F7FA] px-4 py-2.5 text-[12.5px] text-[#526075]">
                      @kreator sedang mengetik balasan...
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-[#F1F3F7] px-5 py-3.5 bg-white shrink-0">
                {activeSession.manualControl ? (
                  <form onSubmit={handleSendManualReply} className="space-y-1.5" noValidate>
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
                        disabled={isReplying}
                        placeholder="Tulis balasan langsung ke @kreator sebagai Brand Manager..."
                        className="flex-1 min-w-0 min-h-[42px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] placeholder:text-[#526075] focus:border-[#6D28D9] focus:outline-none disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={isReplying}
                        className="min-h-[42px] px-4 rounded-[10px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Kirim</span>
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
                    Input pesan terkunci selama sesi masih dikelola otomatis oleh AI.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
