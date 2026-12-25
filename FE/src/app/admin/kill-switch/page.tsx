"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Lock,
  Power,
  ShieldCheck,
  X,
} from "lucide-react";
import { ADMIN_KILLSWITCH_HISTORY } from "@/lib/mock/admin.mock";
import { StatusPill } from "@/components/portal/StatusPill";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAdminPortal } from "@/components/admin/AdminPortalContext";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export default function AdminKillSwitchPage() {
  const {
    searchQuery,
    globalKillSwitchOn,
    setGlobalKillSwitchOn,
    campaigns,
    toggleCampaignEngine,
  } = useAdminPortal();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingCampaignId, setPendingCampaignId] = useState<string | null>(
    null
  );

  useEscapeKey(confirmOpen, () => setConfirmOpen(false));

  const normalized = searchQuery.trim().toLowerCase();
  const filteredCampaigns = campaigns.filter((c) => {
    if (!normalized) return true;
    return (
      c.campaignName.toLowerCase().includes(normalized) ||
      c.statusNote.toLowerCase().includes(normalized)
    );
  });
  const pendingCampaign =
    campaigns.find((campaign) => campaign.id === pendingCampaignId) ?? null;

  function handleConfirmToggle() {
    setGlobalKillSwitchOn(!globalKillSwitchOn);
    setConfirmOpen(false);
  }

  function handleConfirmCampaignToggle() {
    if (!pendingCampaign) return;
    toggleCampaignEngine(pendingCampaign.id);
    setPendingCampaignId(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Global AI Kill-Switch
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Kontrol penghentian darurat engine AI global maupun jeda granular per
          kampanye.
        </p>
      </div>

      <section
        aria-label="Status Engine Global"
        className={`rounded-[14px] border px-5 py-4 flex flex-wrap items-center justify-between gap-4 ${
          globalKillSwitchOn
            ? "bg-[#FFF1F2] border-[#FECDD3]"
            : "bg-[#ECFDF5] border-[#D1FAE5]"
        }`}
      >
        <div className="flex items-start gap-3">
          {globalKillSwitchOn ? (
            <AlertTriangle
              className="w-5 h-5 text-[#BE123C] shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <ShieldCheck
              className="w-5 h-5 text-[#047857] shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <div>
            <p
              className={`text-[14px] font-semibold ${
                globalKillSwitchOn ? "text-[#BE123C]" : "text-[#047857]"
              }`}
            >
              {globalKillSwitchOn
                ? "Status Engine Global: Dijeda Darurat (Kill-Switch Aktif)"
                : "Status Engine Global: Aktif & Terkendali"}
            </p>
            <p
              className={`text-[12.5px] mt-0.5 ${
                globalKillSwitchOn ? "text-[#9F1239]" : "text-[#065F46]"
              }`}
            >
              {globalKillSwitchOn
                ? "Seluruh balasan AI lintas kampanye dihentikan. Portal @kreator dalam mode baca sementara."
                : "Seluruh sesi negosiasi berjalan di bawah batas CPE dan filter Pre-LLM."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className={`inline-flex items-center gap-2 min-h-[40px] rounded-[10px] px-4 text-[13px] font-semibold transition-colors shrink-0 ${
            globalKillSwitchOn
              ? "bg-[#047857] text-white hover:bg-[#065F46]"
              : "bg-[#BE123C] text-white hover:bg-[#9F1239]"
          }`}
        >
          <Power className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>
            {globalKillSwitchOn
              ? "Pulihkan Engine Global"
              : "Aktifkan Kill-Switch Global"}
          </span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-4">
          <div className="pb-3 border-b border-[#F1F3F7]">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Kontrol Jeda Granular per Kampanye
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Hentikan sementara eksekusi AI pada kampanye tertentu tanpa
              memengaruhi kampanye lainnya.
            </p>
          </div>

          <div className="divide-y divide-[#F1F3F7]">
            {filteredCampaigns.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[#526075]">
                Tidak ada kampanye yang cocok dengan pencarian.
              </p>
            ) : (
              filteredCampaigns.map((item) => {
                const isEffectivelyRunning = item.running && !globalKillSwitchOn;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#111827]">
                        {item.campaignName}
                      </p>
                      <p className="text-[12px] text-[#526075] tabular-nums mt-0.5">
                        {item.activeSessions} sesi @kreator aktif,{" "}
                        <span
                          className={
                            isEffectivelyRunning
                              ? "text-[#047857] font-medium"
                              : "text-[#B45309] font-semibold"
                          }
                        >
                          {globalKillSwitchOn
                            ? "Dijeda oleh Kill-Switch Global"
                            : item.statusNote}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEffectivelyRunning}
                      aria-label={`Toggle engine ${item.campaignName}`}
                      disabled={globalKillSwitchOn}
                      onClick={() => setPendingCampaignId(item.id)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                        isEffectivelyRunning
                          ? "bg-[#10B981] border-[#10B981]"
                          : "bg-[#E2E8F0] border-[#78859A]"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                          isEffectivelyRunning
                            ? "translate-x-5.5"
                            : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-4">
            <h2 className="text-[14px] font-semibold text-[#111827] pb-3 border-b border-[#F1F3F7]">
              Dampak Aktivasi (Blast Radius)
            </h2>

            <ul className="divide-y divide-[#F1F3F7] text-[12.5px]">
              <li className="flex items-start gap-2.5 py-3 first:pt-0 text-[#374151]">
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#BE123C]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>
                  Seluruh sesi NEGOTIATING berpindah otomatis ke status
                  ESCALATED.
                </span>
              </li>
              <li className="flex items-start gap-2.5 py-3 text-[#374151]">
                <Lock
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#5B21B6]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>
                  Portal @kreator terkunci ke mode baca sementara tanpa balasan
                  AI baru.
                </span>
              </li>
              <li className="flex items-start gap-2.5 py-3 last:pb-0 text-[#374151]">
                <Bell
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#475569]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>
                  Notifikasi pengambilalihan dikirim otomatis ke Brand Manager
                  terkait.
                </span>
              </li>
            </ul>
          </section>

          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-5 space-y-3">
            <h2 className="text-[14px] font-semibold text-[#111827] pb-3 border-b border-[#F1F3F7]">
              Riwayat Uji & Aktivasi
            </h2>

            <div className="divide-y divide-[#F1F3F7]">
              {ADMIN_KILLSWITCH_HISTORY.map((row) => (
                <div
                  key={row.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#111827] tabular-nums">
                      {row.date} ({row.actor})
                    </p>
                    <p className="text-[12px] text-[#526075] mt-0.5 tabular-nums">
                      {row.scope}, jeda {row.duration} ({row.reason})
                    </p>
                  </div>
                  <StatusPill status={row.status} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090514]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="killswitch-confirm-title"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-[#EAECEF] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.14)] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="killswitch-confirm-title"
                className="text-[16px] font-semibold text-[#111827]"
              >
                {globalKillSwitchOn
                  ? "Pulihkan Engine AI Global?"
                  : "Aktifkan Kill-Switch Global?"}
              </h2>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Tutup konfirmasi"
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-[#526075] hover:text-[#111827]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <p className="text-[13px] text-[#526075] leading-relaxed">
              {globalKillSwitchOn
                ? "Engine AI akan kembali aktif pada kampanye yang tidak dijeda secara individual."
                : "Seluruh balasan AI lintas kampanye akan dihentikan sementara dan status badge sidebar akan berubah menjadi ON."}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-[44px] rounded-[10px] border border-[#E2E8F0] px-3.5 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmToggle}
                className={`min-h-[44px] rounded-[10px] px-4 text-[13px] font-semibold text-white transition-colors ${
                  globalKillSwitchOn
                    ? "bg-[#047857] hover:bg-[#065F46]"
                    : "bg-[#BE123C] hover:bg-[#9F1239]"
                }`}
              >
                {globalKillSwitchOn
                  ? "Ya, Pulihkan Engine"
                  : "Ya, Aktifkan Kill-Switch"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {pendingCampaign ? (
        <ConfirmDialog
          open
          title={
            pendingCampaign.running
              ? "Jeda Engine Kampanye?"
              : "Aktifkan Engine Kampanye?"
          }
          description={
            pendingCampaign.running
              ? `Engine AI untuk kampanye "${pendingCampaign.campaignName}" akan dijeda sementara. Balasan otomatis AI pada sesi kampanye ini tidak akan dikirim sampai engine diaktifkan kembali.`
              : `Engine AI untuk kampanye "${pendingCampaign.campaignName}" akan diaktifkan kembali dan membalas sesi negosiasi secara otomatis.`
          }
          confirmLabel={
            pendingCampaign.running ? "Ya, Jeda Engine" : "Ya, Aktifkan Engine"
          }
          tone={pendingCampaign.running ? "warning" : "primary"}
          onConfirm={handleConfirmCampaignToggle}
          onClose={() => setPendingCampaignId(null)}
        />
      ) : null}
    </div>
  );
}
