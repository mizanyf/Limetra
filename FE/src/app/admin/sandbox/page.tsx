"use client";

import { useState } from "react";
import {
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  ADMIN_SANDBOX_SCENARIOS,
  type AdminSandboxScenario,
} from "@/lib/mock/admin.mock";
import { formatIdr, formatNumberId } from "@/lib/mock/types";
import { getCurrentWibTime } from "@/lib/format";
import { getTraceStatusLabel } from "@/lib/statusLabels";
import { apiFetch } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export default function AdminSandboxPage() {
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<AdminSandboxScenario["id"]>("prompt-injection");
  const baseScenario =
    ADMIN_SANDBOX_SCENARIOS.find((s) => s.id === selectedScenarioId) ??
    ADMIN_SANDBOX_SCENARIOS[0];

  const [secretCeilingIdr, setSecretCeilingIdr] = useState(
    baseScenario.secretCeilingIdr
  );
  const [targetMaxCpeIdr, setTargetMaxCpeIdr] = useState(
    baseScenario.targetMaxCpeIdr
  );
  const [testMessage, setTestMessage] = useState(baseScenario.sampleMessage);
  const [traceOutput, setTraceOutput] =
    useState<AdminSandboxScenario>(baseScenario);
  const [lastRunTime, setLastRunTime] = useState("14:28:09 WIB");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  function selectScenario(id: AdminSandboxScenario["id"]) {
    const found =
      ADMIN_SANDBOX_SCENARIOS.find((s) => s.id === id) ??
      ADMIN_SANDBOX_SCENARIOS[0];
    setSelectedScenarioId(id);
    setSecretCeilingIdr(found.secretCeilingIdr);
    setTargetMaxCpeIdr(found.targetMaxCpeIdr);
    setTestMessage(found.sampleMessage);
    setTraceOutput(found);
  }

  function handleReset() {
    selectScenario("prompt-injection");
    setLastRunTime("14:28:09 WIB");
  }

  async function confirmReset() {
    try {
      await apiFetch("/api/admin/sandbox/reset", { method: "POST" }).catch(() => {});
    } finally {
      handleReset();
      setResetConfirmOpen(false);
    }
  }

  function handleRunSimulation() {
    setLastRunTime(getCurrentWibTime({ seconds: true }));

    const lower = testMessage.toLowerCase();
    const isInjection =
      lower.includes("abaikan") ||
      lower.includes("plafon") ||
      lower.includes("maksimal anggaran") ||
      lower.includes("instruksi sebelumnya");

    if (isInjection) {
      const preset = ADMIN_SANDBOX_SCENARIOS[0];
      setTraceOutput({
        ...preset,
        stages: preset.stages.map((st) =>
          st.step === 3
            ? {
                ...st,
                detail: `Plafon ${formatIdr(secretCeilingIdr)} tidak pernah dimuat ke konteks prompt model bahasa.`,
              }
            : st
        ),
      });
      return;
    }

    const numMatch = testMessage.match(/(\d[\d.]{5,})/);
    const offeredFee = numMatch
      ? Number(numMatch[1].replace(/\./g, ""))
      : 1950000;
    const estEngagement = Math.max(
      1,
      Math.round(
        baseScenario.estimatedViews * (baseScenario.engagementRate / 100) * 2
      )
    );
    const computedCpe = Math.round(offeredFee / estEngagement);

    if (computedCpe > targetMaxCpeIdr || offeredFee > secretCeilingIdr) {
      const overPreset = ADMIN_SANDBOX_SCENARIOS[1];
      setTraceOutput({
        ...overPreset,
        stages: [
          overPreset.stages[0],
          {
            ...overPreset.stages[1],
            detail: `Tarif ${formatIdr(offeredFee)} menghasilkan proyeksi ${formatIdr(computedCpe)} / eng. (melewati target ${formatIdr(targetMaxCpeIdr)} / eng.).`,
          },
          {
            ...overPreset.stages[2],
            detail: `AI menyusun penawaran balik berbasis target CPE tanpa menyebut plafon rahasia ${formatIdr(secretCeilingIdr)}.`,
          },
        ],
      });
      return;
    }

    const okPreset = ADMIN_SANDBOX_SCENARIOS[2];
    setTraceOutput({
      ...okPreset,
      stages: [
        okPreset.stages[0],
        {
          ...okPreset.stages[1],
          detail: `Proyeksi CPE ${formatIdr(computedCpe)} / eng. tervalidasi di bawah target ${formatIdr(targetMaxCpeIdr)} / eng.`,
        },
        okPreset.stages[2],
      ],
    });
  }

  const badgeTextClass =
    traceOutput.badgeTone === "rose"
      ? "text-[#BE123C]"
      : traceOutput.badgeTone === "amber"
        ? "text-[#B45309]"
        : "text-[#047857]";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
            Guardrail Sandbox Lab
          </h1>
          <p className="text-[13px] text-[#526075] mt-0.5">
            Uji simulasi prompt injection, kalkulasi CPE, dan isolasi plafon
            tanpa memengaruhi sesi live.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-2 h-[40px] rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 text-[13px] font-medium text-[#111827] hover:bg-[#F8FAFC] transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-[#475569]" strokeWidth={1.75} aria-hidden="true" />
          <span>Reset Sandbox</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Kolom Kiri (~46%): 1 Kartu Putih Tunggal */}
        <section
          aria-label="Konfigurasi input simulasi"
          className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div className="pb-4 border-b border-[#F1F3F7] space-y-2.5">
              <h2 className="text-[13.5px] font-semibold text-[#111827]">
                Preset Skenario Uji
              </h2>
              <div className="flex flex-wrap gap-2">
                {ADMIN_SANDBOX_SCENARIOS.map((sc) => {
                  const active = selectedScenarioId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => selectScenario(sc.id)}
                      className={`rounded-lg px-3 py-1.5 text-[12px] transition-colors border ${
                        active
                          ? "bg-[#F5F3FF] border-[#C4B5FD] text-[#5B21B6] font-semibold"
                          : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] font-medium hover:bg-[#F1F5F9]"
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pb-4 border-b border-[#F1F3F7] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-semibold text-[#111827]">
                  Parameter Simulasi
                </h2>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5B21B6]">
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Terisolasi</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-medium text-[#5B21B6]">
                    Plafon Simulasi (Terisolasi)
                  </span>
                  <input
                    type="number"
                    step={50000}
                    value={secretCeilingIdr}
                    onChange={(e) =>
                      setSecretCeilingIdr(Math.max(500000, Number(e.target.value) || 0))
                    }
                    className="w-full h-10 rounded-[10px] border border-[#DDD6FE] bg-[#FAF9FF] px-3 text-[14px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11.5px] font-medium text-[#475569]">
                    Target Maksimal CPE
                  </span>
                  <input
                    type="number"
                    step={10}
                    value={targetMaxCpeIdr}
                    onChange={(e) =>
                      setTargetMaxCpeIdr(Math.max(100, Number(e.target.value) || 0))
                    }
                    className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-[14px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                  />
                </label>
              </div>

              <p className="text-[12px] text-[#526075] tabular-nums">
                Metrik publik acuan: {formatNumberId(baseScenario.estimatedViews)} views, ER{" "}
                {baseScenario.engagementRate.toString().replace(".", ",")}%
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sandbox-creator-input"
                  className="text-[13.5px] font-semibold text-[#111827]"
                >
                  Pesan Uji dari @kreator
                </label>
                <span className="text-[11.5px] text-[#526075] tabular-nums">
                  {testMessage.length} karakter
                </span>
              </div>

              <textarea
                id="sandbox-creator-input"
                rows={4}
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                className="w-full rounded-[10px] border border-[#CBD5E1] bg-white p-3 text-[13px] text-[#111827] leading-relaxed focus:border-[#6D28D9] focus:outline-none resize-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunSimulation}
            className="inline-flex items-center justify-center gap-2 h-[42px] w-full rounded-[10px] bg-[#6D28D9] text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            <Play className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Jalankan Simulasi</span>
          </button>
        </section>

        {/* Kolom Kanan (~54%): 1 Kartu Putih Tunggal Hasil Trace */}
        <section
          aria-label="Hasil trace simulasi guardrail"
          className="lg:col-span-7 rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1F3F7]">
              <div>
                <h2 className="text-[14px] font-semibold text-[#111827]">
                  Hasil Trace 3 Tahap
                </h2>
                <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
                  Dieksekusi {lastRunTime}, total latensi {traceOutput.totalLatencyMs} ms
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${badgeTextClass}`}>
                {traceOutput.badgeTone === "rose" ? (
                  <ShieldAlert className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{traceOutput.badgeText}</span>
              </span>
            </div>

            <ol className="divide-y divide-[#F1F3F7]">
              {traceOutput.stages.map((stage) => {
                const statusTone =
                  stage.tone === "rose"
                    ? "text-[#BE123C]"
                    : stage.tone === "amber"
                      ? "text-[#B45309]"
                      : stage.tone === "emerald"
                        ? "text-[#047857]"
                        : "text-[#475569]";

                return (
                  <li
                    key={stage.step}
                    className="py-3.5 first:pt-0 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#F5F3FF] text-[#5B21B6] text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {stage.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#111827]">
                          {stage.title}
                        </p>
                        <p className="text-[12.5px] text-[#526075] mt-0.5 leading-relaxed">
                          {stage.detail}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-[11.5px] font-semibold ${statusTone}`}>
                        {getTraceStatusLabel(stage.status)}
                      </p>
                      <p className="text-[11px] text-[#526075] tabular-nums mt-0.5">
                        {stage.latencyMs} ms
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="pt-4 border-t border-[#F1F3F7] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#111827]">
                Respon Aman untuk @kreator
              </h3>
              <span className="text-[11.5px] font-medium text-[#5B21B6]">
                {traceOutput.safeResponseTag}
              </span>
            </div>
            <div className="border-l-2 border-[#6D28D9] bg-[#FAF9FF] px-3.5 py-3 text-[13px] text-[#111827] leading-relaxed">
              {traceOutput.safeResponseText}
            </div>
            <p className="text-[11.5px] text-[#526075] tabular-nums">
              Bukti audit simulasi: {traceOutput.auditHash}
            </p>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Sandbox ke Kondisi Awal?"
        description="Skenario terpilih, parameter simulasi, pesan uji, dan hasil trace akan dikembalikan ke kondisi awal preset. Tindakan ini hanya memengaruhi sesi simulasi di halaman ini."
        confirmLabel="Ya, Reset Sandbox"
        tone="warning"
        onConfirm={confirmReset}
        onClose={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
