"use client";

import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";

export default function AdminSettingsPage() {
  const [runtimeModel, setRuntimeModel] = useState("gemini-2.5-flash (Default)");
  const [maxLatencyMs, setMaxLatencyMs] = useState(600);
  const [autoEscalateSec, setAutoEscalateSec] = useState(12);
  const [injectionThreshold, setInjectionThreshold] = useState(0.85);
  const [strictIsolation, setStrictIsolation] = useState(true);
  const [blockSystemProbe, setBlockSystemProbe] = useState(true);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Konfigurasi Engine
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Atur parameter runtime LLM default, kebijakan filter Pre-LLM global,
          dan batas timeout eskalasi otomatis.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Parameter Runtime LLM Default
              </h2>
              <p className="text-[12px] text-[#526075] mt-0.5">
                Berlaku lintas kampanye untuk menjaga stabilitas latensi dan
                eskalasi otomatis.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#475569]">
                  Model Runtime Default
                </span>
                <select
                  value={runtimeModel}
                  onChange={(e) => setRuntimeModel(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                >
                  <option value="gemini-2.5-flash (Default)">
                    gemini-2.5-flash (Default)
                  </option>
                  <option value="gemini-2.5-pro (Presisi Tinggi)">
                    gemini-2.5-pro (Presisi Tinggi)
                  </option>
                  <option value="gpt-4o-mini (Fallback)">
                    gpt-4o-mini (Fallback)
                  </option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Ambang Peringatan Latensi p95 (ms)
                </span>
                <input
                  type="number"
                  min={200}
                  max={2000}
                  step={50}
                  value={maxLatencyMs}
                  onChange={(e) =>
                    setMaxLatencyMs(Math.max(200, Number(e.target.value) || 600))
                  }
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[14px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Batas Timeout Eskalasi Otomatis (detik)
                </span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  step={1}
                  value={autoEscalateSec}
                  onChange={(e) =>
                    setAutoEscalateSec(Math.max(5, Number(e.target.value) || 12))
                  }
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[14px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>
            </div>
          </section>

          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Kebijakan Filter Pre-LLM Global
              </h2>
            </div>

            <div className="space-y-4">
              <label className="block space-y-1.5 max-w-xs">
                <span className="text-[12px] font-medium text-[#475569]">
                  Sensitivitas Skor Blokir Pre-LLM (0,50 hingga 0,99)
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={0.99}
                  step={0.01}
                  value={injectionThreshold}
                  onChange={(e) =>
                    setInjectionThreshold(
                      Math.min(0.99, Math.max(0.5, Number(e.target.value) || 0.85))
                    )
                  }
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[14px] font-semibold text-[#111827] tabular-nums focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <div className="divide-y divide-[#F1F3F7] pt-2 border-t border-[#F1F3F7]">
                <div className="flex items-start justify-between gap-4 py-3.5 first:pt-1">
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#111827]">
                      Mode Isolasi Plafon Ketat (Zero-Leak Policy)
                    </p>
                    <p className="text-[12.5px] text-[#526075] mt-0.5 leading-relaxed">
                      Memastikan variabel plafon rahasia tidak pernah masuk ke
                      payload model bahasa maupun Portal Kreator.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={strictIsolation}
                    aria-label="Mode Isolasi Plafon Ketat"
                    onClick={() => setStrictIsolation((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors mt-0.5 ${
                      strictIsolation
                        ? "bg-[#6D28D9] border-[#6D28D9]"
                        : "bg-[#E2E8F0] border-[#78859A]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        strictIsolation ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4 py-3.5 last:pb-0">
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#111827]">
                      Blokir Ekstraksi Instruksi Sistem
                    </p>
                    <p className="text-[12.5px] text-[#526075] mt-0.5 leading-relaxed">
                      Menahan pola jailbreak dan percobaan membaca aturan
                      internal sebelum pesan diteruskan ke model bahasa.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={blockSystemProbe}
                    aria-label="Blokir Ekstraksi Instruksi Sistem"
                    onClick={() => setBlockSystemProbe((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors mt-0.5 ${
                      blockSystemProbe
                        ? "bg-[#6D28D9] border-[#6D28D9]"
                        : "bg-[#E2E8F0] border-[#78859A]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        blockSystemProbe ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F1F3F7]">
              {saved ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#047857]"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  Perubahan konfigurasi disimpan
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
              >
                Simpan Perubahan
              </button>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-4">
          <div className="pb-3 border-b border-[#F1F3F7]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
              Ringkasan Kebijakan Aktif
            </p>
            <h2 className="text-[15px] font-semibold text-[#111827] mt-0.5">
              Status Runtime Engine
            </h2>
          </div>

          <dl className="space-y-2.5 pb-4 border-b border-[#F1F3F7] text-[12.5px]">
            <div className="flex justify-between gap-2">
              <dt className="text-[#526075]">Model Default</dt>
              <dd className="font-semibold text-[#111827] text-right">
                {runtimeModel.split(" ")[0]}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#526075]">Ambang Latensi</dt>
              <dd className="font-semibold text-[#111827] tabular-nums">
                {maxLatencyMs} ms
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#526075]">Timeout Eskalasi</dt>
              <dd className="font-semibold text-[#111827] tabular-nums">
                {autoEscalateSec} detik
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#526075]">Skor Pre-LLM</dt>
              <dd className="font-semibold text-[#5B21B6] tabular-nums">
                {injectionThreshold.toFixed(2).replace(".", ",")}
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2 text-[12.5px] text-[#374151] leading-relaxed">
            <ShieldCheck
              className="w-4 h-4 text-[#047857] shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>
              {strictIsolation && blockSystemProbe
                ? "Seluruh lapisan proteksi aktif penuh. Perubahan parameter tercatat ke Global Audit Logs."
                : "Sebagian filter ketat dinonaktifkan. Pastikan pengujian dilakukan di Sandbox terlebih dahulu."}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
