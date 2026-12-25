"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { formatIdr } from "@/lib/mock/types";
import { apiFetch, handleUnauthorized } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBrandPortal } from "@/components/brand/BrandPortalContext";

interface TraceStep {
  step: number;
  title: string;
  detail: string;
  status: "LOLOS" | "AKTIF";
  latencyMs: number;
}

export default function BrandAgentBrainPage() {
  const router = useRouter();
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
    saveAgentBrain,
    savingAgentBrain,
  } = useBrandPortal();

  const [trace, setTrace] = useState<TraceStep[]>([]);
  const [traceSessionName, setTraceSessionName] = useState<string>("");
  const [loadingTrace, setLoadingTrace] = useState(true);
  const [traceError, setTraceError] = useState("");
  const [traceReloadKey, setTraceReloadKey] = useState(0);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);

  // Fetch latest trace using authenticated apiFetch
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    if (campaignId === "new" || campaignId === "demo") {
      setTrace([]);
      setTraceError("");
      setLoadingTrace(false);
      return () => controller.abort();
    }

    async function fetchTrace() {
      setLoadingTrace(true);
      setTraceError("");
      try {
        const res = await apiFetch(
          `/api/campaigns/${encodeURIComponent(campaignId)}/trace/latest`,
          { signal }
        );
        if (signal.aborted) return;

        if (res.status === 401) {
          handleUnauthorized(router);
          return;
        }

        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (signal.aborted) return;
          setTrace(Array.isArray(data?.trace) ? data.trace : []);
          setTraceSessionName(
            typeof data?.sessionName === "string" ? data.sessionName : ""
          );
        } else {
          setTrace([]);
          setTraceSessionName("");
          setTraceError("Gagal memuat jejak evaluasi terakhir.");
        }
      } catch (err: unknown) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }
        setTrace([]);
        setTraceError("Tidak dapat terhubung ke server. Coba lagi.");
      } finally {
        if (!signal.aborted) setLoadingTrace(false);
      }
    }

    fetchTrace();
    return () => controller.abort();
  }, [campaignId, router, traceReloadKey]);

  function openSaveConfirm() {
    if (savingAgentBrain) return;
    setSaveError("");
    setSaveSuccess("");
    setSaveConfirmOpen(true);
  }

  async function handleConfirmSave() {
    if (savingAgentBrain) return;
    setSaveError("");
    setSaveSuccess("");
    const result = await saveAgentBrain();
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setSaveSuccess("Pengaturan Agent Brain berhasil disimpan.");
    setSaveConfirmOpen(false);
  }

  const escalationThresholdIdr = Math.round(
    (secretCeilingIdr * escalationThresholdPct) / 100
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Aturan Negosiasi AI
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Atur batas anggaran rahasia, target CPE, dan pilihan benefit non-tunai
            untuk kampanye ini.
          </p>
        </div>
        <button
          type="button"
          onClick={openSaveConfirm}
          disabled={savingAgentBrain}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Save className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Simpan Perubahan</span>
        </button>
      </div>

      {saveSuccess ? (
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[12.5px] text-[#047857]"
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{saveSuccess}</span>
        </p>
      ) : null}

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
                  Ambang Eskalasi Otomatis (% dari Batas Anggaran Internal)
                </label>
                <span className="font-semibold text-[#5B21B6] tabular-nums shrink-0">
                  {escalationThresholdPct}% ({formatIdr(escalationThresholdIdr)} / sesi)
                </span>
              </div>
              <input
                id="escalation-slider"
                type="range"
                min={100}
                max={300}
                step={5}
                value={escalationThresholdPct}
                onChange={(e) =>
                  setEscalationThresholdPct(Number(e.target.value))
                }
                className="w-full accent-[#6D28D9] cursor-pointer"
              />
              <p className="text-[11.5px] text-[#6B7280] leading-relaxed">
                Sesi otomatis dialihkan ke Brand Manager bila permintaan kreator
                melebihi nilai ini. Rentang yang diizinkan server: 100%–300% dari
                batas anggaran internal.
              </p>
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
              {tradeOffRules.length === 0 ? (
                <p className="text-[12.5px] text-[#526075] py-2">
                  Belum ada aturan benefit non-tunai pada kampanye ini.
                </p>
              ) : (
                tradeOffRules.map((rule) => (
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
                      onClick={() => {
                        toggleTradeOffRule(rule.id);
                        setSaveSuccess("");
                        setSaveError("");
                      }}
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
                ))
              )}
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
          ) : traceError ? (
            <div className="flex flex-col items-center gap-2.5 py-6 text-center">
              <p role="alert" className="text-[12.5px] text-[#BE123C]">
                {traceError}
              </p>
              <button
                type="button"
                onClick={() => setTraceReloadKey((key) => key + 1)}
                className="inline-flex items-center justify-center min-h-[44px] rounded-[8px] border border-[#CBD5E1] bg-white px-4 text-[12px] font-semibold text-[#374151] hover:bg-[#F8FAFC]"
              >
                Coba Lagi
              </button>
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
                <Search
                  className="w-5 h-5 text-[#6D28D9]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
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
              onClick={() => {
                setManualTakeoverActive(!manualTakeoverActive);
                setSaveSuccess("");
                setSaveError("");
              }}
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

      <ConfirmDialog
        open={saveConfirmOpen}
        title="Simpan Perubahan Agent Brain?"
        description={`Batas anggaran internal (${formatIdr(
          secretCeilingIdr
        )}), target CPE (${formatIdr(
          targetMaxCpeIdr
        )}), ambang eskalasi, dan aturan benefit non-tunai akan langsung berlaku pada ronde negosiasi berikutnya.`}
        confirmLabel="Ya, Simpan Perubahan"
        loadingLabel="Menyimpan..."
        tone="primary"
        loading={savingAgentBrain}
        error={saveError}
        onConfirm={handleConfirmSave}
        onClose={() => {
          if (savingAgentBrain) return;
          setSaveConfirmOpen(false);
          setSaveError("");
        }}
      />
    </div>
  );
}
