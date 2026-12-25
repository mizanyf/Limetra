"use client";

import { useEffect, useState } from "react";
import { Lock, ShieldCheck, UserCheck } from "lucide-react";
import { formatIdr } from "@/lib/mock/types";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

interface TraceStep {
  step: number;
  title: string;
  detail: string;
  status: "LOLOS" | "AKTIF";
  latencyMs: number;
}

export default function BrandAgentBrainPage() {
  const {
    campaignId,
    secretCeilingIdr,
    setSecretCeilingIdr,
    targetMaxCpeIdr,
    setTargetMaxCpeIdr,
    escalationThresholdPct,
    setEscalationThresholdPct,
    manualTakeoverActive,
    setManualTakeoverActive,
    tradeOffRules,
    toggleTradeOffRule,
  } = useBrandPortal();

  const [trace, setTrace] = useState<TraceStep[]>([]);
  const [traceSessionName, setTraceSessionName] = useState<string>("");
  const [loadingTrace, setLoadingTrace] = useState(true);

  // Fetch latest trace
  useEffect(() => {
    async function fetchTrace() {
      if (campaignId === "new") {
        setTrace([]);
        setLoadingTrace(false);
        return;
      }

      setLoadingTrace(true);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/campaigns/${encodeURIComponent(campaignId)}/trace/latest`,
          { credentials: "include" }
        );

        if (res.ok) {
          const data = await res.json();
          setTrace(data.trace || []);
          setTraceSessionName(data.sessionName || "");
        } else {
          setTrace([]);
        }
      } catch (err) {
        console.error("Failed to fetch trace:", err);
        setTrace([]);
      } finally {
        setLoadingTrace(false);
      }
    }

    fetchTrace();
  }, [campaignId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Aturan Negosiasi AI
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Atur batas anggaran rahasia, target CPE, dan pilihan benefit non-tunai
          untuk kampanye ini.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Batas Anggaran & Target CPE
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#5B21B6]">
                <Lock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Dirahasiakan dari AI</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Batas Maksimal Anggaran Internal (IDR)
                </span>
                <input
                  type="number"
                  step={50000}
                  min={500000}
                  value={secretCeilingIdr}
                  onChange={(e) =>
                    setSecretCeilingIdr(Math.max(500000, Number(e.target.value) || 0))
                  }
                  className="w-full h-11 rounded-[10px] border border-[#DDD6FE] bg-[#FAF9FF] px-3.5 text-[15px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Target Maksimal CPE (IDR / eng.)
                </span>
                <input
                  type="number"
                  step={10}
                  min={100}
                  value={targetMaxCpeIdr}
                  onChange={(e) =>
                    setTargetMaxCpeIdr(Math.max(100, Number(e.target.value) || 0))
                  }
                  className="w-full h-11 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[15px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#F1F3F7]">
              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <label
                  htmlFor="escalation-slider"
                  className="font-medium text-[#374151]"
                >
                  Ambang Eskalasi Otomatis di Atas Target CPE
                </label>
                <span className="font-semibold text-[#5B21B6] tabular-nums shrink-0">
                  +{escalationThresholdPct}% (
                  {formatIdr(
                    Math.round(
                      targetMaxCpeIdr * (1 + escalationThresholdPct / 100)
                    )
                  )}{" "}
                  / eng.)
                </span>
              </div>
              <input
                id="escalation-slider"
                type="range"
                min={5}
                max={25}
                value={escalationThresholdPct}
                onChange={(e) =>
                  setEscalationThresholdPct(Number(e.target.value))
                }
                className="w-full accent-[#6D28D9] cursor-pointer"
              />
            </div>
          </section>

          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-4">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Matriks Benefit Non-Tunai
              </h2>
              <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
                Konsesi yang boleh ditawarkan agar biaya tunai tetap di bawah{" "}
                {formatIdr(secretCeilingIdr)}.
              </p>
            </div>

            <div className="divide-y divide-[#F1F3F7]">
              {tradeOffRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold text-[#111827]">
                        {rule.name}
                      </p>
                      <span className="text-[11px] font-medium text-[#5B21B6]">
                        {rule.weightLabel}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#526075] leading-relaxed">
                      {rule.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Aktifkan aturan ${rule.name}`}
                    onClick={() => toggleTradeOffRule(rule.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors mt-0.5 ${
                      rule.enabled
                        ? "bg-[#6D28D9] border-[#6D28D9]"
                        : "bg-[#E2E8F0] border-[#78859A]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        rule.enabled ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-5">
          <div className="pb-3 border-b border-[#F1F3F7]">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              {traceSessionName ? `Jejak Evaluasi Terakhir (${traceSessionName})` : "Jejak Evaluasi Terakhir"}
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Rangkaian validasi 4 tahap pada evaluasi penawaran terakhir.
            </p>
          </div>

          {loadingTrace ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3 animate-pulse">
                  <div className="w-6 h-6 rounded-full bg-slate-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-200 rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : trace.length > 0 ? (
            <ol className="divide-y divide-[#F1F3F7]">
              {trace.map((item) => (
                <li
                  key={item.step}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#ECFDF5] text-[#047857] text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#111827]">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#526075] mt-0.5 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857]">
                      <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      {item.status}
                    </span>
                    <p className="text-[11px] text-[#526075] tabular-nums mt-0.5">
                      {item.latencyMs} ms
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-3">
                <span className="text-2xl">🔍</span>
              </div>
              <p className="text-[13px] font-medium text-[#111827] mb-1">
                Belum Ada Jejak Evaluasi
              </p>
              <p className="text-[12px] text-[#526075] max-w-xs">
                Jejak validasi akan muncul setelah ada negosiasi pertama yang diproses oleh AI.
              </p>
            </div>
          )}

          <div
            id="takeover"
            className="pt-4 border-t border-[#F1F3F7] flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-2.5">
              <UserCheck
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  manualTakeoverActive ? "text-[#B45309]" : "text-[#5B21B6]"
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div>
                <p className="text-[13px] font-semibold text-[#111827]">
                  Mode Ambil Alih Manual
                </p>
                <p className="text-[12px] text-[#526075] leading-relaxed">
                  {manualTakeoverActive
                    ? "Balasan AI dijeda sementara. Seluruh pesan ditangani Brand Manager."
                    : "Ambil alih negosiasi aktif secara langsung kapan saja."}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={manualTakeoverActive}
              aria-label="Aktifkan Mode Ambil Alih Manual"
              onClick={() => setManualTakeoverActive(!manualTakeoverActive)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                manualTakeoverActive
                  ? "bg-[#B45309] border-[#B45309]"
                  : "bg-[#E2E8F0] border-[#78859A]"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  manualTakeoverActive ? "translate-x-5.5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
