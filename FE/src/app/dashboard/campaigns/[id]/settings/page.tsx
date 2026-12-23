"use client";

import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";

const BRAND_TEAM_MEMBERS = [
  {
    id: "tm-1",
    initials: "BM",
    roleTitle: "Brand Manager",
    scope: "Persetujuan Akhir, Ambil Alih Chat, Batas Anggaran",
    access: "Pemilik",
  },
  {
    id: "tm-2",
    initials: "CO",
    roleTitle: "Campaign Operations",
    scope: "Pantau Sesi, Antrean Persetujuan, Undang Kreator",
    access: "Editor",
  },
  {
    id: "tm-3",
    initials: "FL",
    roleTitle: "Finance Reviewer",
    scope: "Kontrak PDF, Ringkasan Verifikasi, Riwayat Audit",
    access: "Baca Saja",
  },
];

export default function BrandSettingsPage() {
  const [campaignName, setCampaignName] = useState("Kampanye Aktif");
  const [platformScope, setPlatformScope] = useState("TikTok & Instagram");
  const [publishWindow, setPublishWindow] = useState("14 Hari pasca-approval");

  const [notifyHitl, setNotifyHitl] = useState(true);
  const [notifyEscalation, setNotifyEscalation] = useState(true);
  const [autoPdfDraft, setAutoPdfDraft] = useState(true);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
          Pengaturan Kampanye
        </h1>
        <p className="text-[13px] text-[#526075] mt-0.5">
          Kelola informasi kampanye, notifikasi persetujuan, dan hak akses tim
          Brand.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Informasi Kampanye
              </h2>
              <p className="text-[12px] text-[#526075] mt-0.5">
                Identitas publik kampanye yang tampil pada Portal Kreator dan
                ringkasan kontrak.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#475569]">
                  Nama Kampanye
                </span>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13.5px] font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Kanal Utama
                </span>
                <input
                  type="text"
                  value={platformScope}
                  onChange={(e) => setPlatformScope(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12px] font-medium text-[#475569]">
                  Batas Waktu Tayang
                </span>
                <input
                  type="text"
                  value={publishWindow}
                  onChange={(e) => setPublishWindow(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                />
              </label>
            </div>
          </section>

          <section className="rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-5">
            <div className="pb-3 border-b border-[#F1F3F7]">
              <h2 className="text-[14px] font-semibold text-[#111827]">
                Notifikasi & Otomatisasi Persetujuan
              </h2>
            </div>

            <div className="divide-y divide-[#F1F3F7]">
              {[
                {
                  id: "notify-hitl",
                  title: "Notifikasi Antrean Persetujuan",
                  desc: "Kirim peringatan instan saat @kreator menyetujui penawaran dan menunggu persetujuan manual.",
                  checked: notifyHitl,
                  toggle: () => setNotifyHitl((v) => !v),
                },
                {
                  id: "notify-esc",
                  title: "Peringatan Eskalasi Tarif",
                  desc: "Beri tahu Brand Manager ketika penawaran melewati batas CPE dan status berpindah ke ESCALATED.",
                  checked: notifyEscalation,
                  toggle: () => setNotifyEscalation((v) => !v),
                },
                {
                  id: "auto-pdf",
                  title: "Siapkan Draf Sertifikat Audit Otomatis",
                  desc: "Susun pratinjau Kontrak PDF segera setelah status mencapai PENDING_APPROVAL.",
                  checked: autoPdfDraft,
                  toggle: () => setAutoPdfDraft((v) => !v),
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#111827]">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-[#526075] mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    aria-label={item.title}
                    onClick={item.toggle}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors mt-0.5 ${
                      item.checked
                        ? "bg-[#6D28D9] border-[#6D28D9]"
                        : "bg-[#E2E8F0] border-[#78859A]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        item.checked ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F1F3F7]">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#047857]">
                  <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  Preferensi disimpan
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[40px] rounded-[10px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white hover:bg-[#5B21B6] transition-colors"
              >
                Simpan Pengaturan
              </button>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 rounded-[14px] bg-white border border-[#EAECEF] p-6 space-y-4">
          <div className="pb-3 border-b border-[#F1F3F7]">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Daftar Akses Tim Brand
            </h2>
            <p className="text-[12px] text-[#526075] mt-0.5">
              Pembagian hak akses persetujuan kontrak dan akses batas anggaran
              internal.
            </p>
          </div>

          <ul className="divide-y divide-[#F1F3F7]">
            {BRAND_TEAM_MEMBERS.map((member) => (
              <li
                key={member.id}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#F5F3FF] text-[#5B21B6] text-[12px] font-semibold flex items-center justify-center shrink-0">
                    {member.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#111827]">
                      {member.roleTitle}
                    </p>
                    <p className="text-[12px] text-[#526075] mt-0.5 leading-relaxed">
                      {member.scope}
                    </p>
                  </div>
                </div>
                <span className="text-[11.5px] font-semibold text-[#5B21B6] shrink-0">
                  {member.access}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-[#F1F3F7] flex items-start gap-2 text-[12px] text-[#475569]">
            <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Hanya peran Pemilik yang dapat mengubah batas anggaran rahasia dan
              menyetujui kontrak final.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
