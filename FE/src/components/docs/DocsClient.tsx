"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Search, X } from "lucide-react";

interface DocSectionMeta {
  id: string;
  label: string;
  keywords: string;
}

const SECTIONS: DocSectionMeta[] = [
  {
    id: "memulai",
    label: "1. Memulai",
    keywords: "daftar register login masuk google oauth verifikasi email akun",
  },
  {
    id: "kampanye",
    label: "2. Kampanye",
    keywords: "kampanye buat campaign budget secret ceiling target cpe deliverables",
  },
  {
    id: "negosiasi",
    label: "3. Alur Negosiasi",
    keywords: "negosiasi kreator magic link token ai counter offer approve reject tradeoff",
  },
  {
    id: "notifikasi",
    label: "4. Notifikasi & Email",
    keywords: "notifikasi lonceng bell unread tandai semua dibaca email resend",
  },
  {
    id: "profil-keamanan",
    label: "5. Profil & Keamanan",
    keywords: "profil nama ganti kata sandi password google lokal tim member",
  },
  {
    id: "hitl-audit",
    label: "6. HITL, Takeover & Audit",
    keywords: "hitl antrean persetujuan takeover ambil alih chat kontrak pdf audit log",
  },
  {
    id: "faq-troubleshooting",
    label: "7. FAQ & Troubleshooting",
    keywords: "faq troubleshooting verifikasi tidak masuk lupa sandi link tidak valid gagal memuat",
  },
];

export default function DocsClient() {
  const [activeId, setActiveId] = useState<string>("memulai");
  const [query, setQuery] = useState<string>("");

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  const isMatch = (id: string) => visibleSections.some((s) => s.id === id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0.05 }
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [query]);

  const scrollToSection = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#090514] text-white font-sans relative overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_15%_10%,rgba(109,40,217,0.16),transparent_65%),radial-gradient(ellipse_50%_40%_at_85%_90%,rgba(45,212,191,0.08),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1264px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Beranda</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  Ke Dashboard
                </Link>
              </div>

              {/* Search box */}
              <div className="relative">
                <label htmlFor="docs-search" className="sr-only">
                  Cari topik dokumentasi
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="docs-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari topik (mis. Google, HITL, sandi)..."
                  className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.05] pl-9 pr-9 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-[#A78BFA] focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  <BookOpen className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                  <span>Daftar Isi</span>
                </p>
                <nav
                  aria-label="Daftar isi panduan"
                  className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0 lg:border-l lg:border-white/10"
                >
                  {visibleSections.map((sec) => {
                    const isActive = activeId === sec.id;
                    return (
                      <a
                        key={sec.id}
                        href={`#${sec.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(sec.id);
                        }}
                        className={`shrink-0 whitespace-nowrap rounded-lg lg:rounded-none lg:rounded-r-lg px-3 py-2 lg:pl-4 lg:-ml-px lg:border-l-2 text-left text-xs sm:text-sm transition-colors ${
                          isActive
                            ? "bg-white/[0.08] font-semibold text-white lg:border-l-[#A78BFA]"
                            : "text-slate-400 lg:border-l-transparent hover:bg-white/[0.04] hover:text-slate-200"
                        }`}
                      >
                        {sec.label}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </div>
          </aside>

          {/* Content */}
          <article className="lg:col-span-8 xl:col-span-9 max-w-3xl space-y-14">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C4B5FD]">
                Dokumentasi Pengguna Limetra
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Panduan Lengkap Platform Limetra
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                Panduan langkah demi langkah untuk tim Brand, Agensi, dan Kreator
                dalam mengelola kampanye, menegosiasikan rate card secara aman
                dengan guardrail deterministik, hingga menerbitkan kontrak PDF.
              </p>
            </header>

            {visibleSections.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  Tidak ada topik yang cocok dengan pencarian &ldquo;{query}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-[#6D28D9] px-4 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                >
                  Tampilkan Semua Topik
                </button>
              </div>
            ) : null}

            {/* 1. Memulai */}
            {isMatch("memulai") && (
              <section id="memulai" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-6">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  1. Memulai (Getting Started)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">
                      Daftar Manual (Email &amp; Kata Sandi)
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      Buka halaman{" "}
                      <Link href="/daftar" className="font-semibold text-[#C4B5FD] hover:underline">
                        /daftar
                      </Link>
                      , isi nama lengkap, nama brand/agensi, email, dan kata sandi (min. 6 karakter).
                      Sistem akan mengirim tautan verifikasi email yang berlaku 24 jam.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">
                      Masuk dengan Google OAuth
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      Klik tombol Google di halaman{" "}
                      <Link href="/masuk" className="font-semibold text-[#C4B5FD] hover:underline">
                        /masuk
                      </Link>{" "}
                      untuk membuat akun atau login instan (email otomatis terverifikasi).
                      Jika email sudah terdaftar manual dengan kata sandi, gunakan login kata sandi demi keamanan akun.
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs sm:text-sm leading-relaxed text-slate-300 space-y-2">
                  <p className="font-semibold text-white">Verifikasi Email</p>
                  <p>
                    Klik tautan di email Anda untuk membuka halaman <code>/verifikasi-email</code>.
                    Setelah sukses, Anda otomatis diarahkan ke halaman masuk dalam 3 detik.
                    Jika belum terverifikasi, banner pengingat di dashboard menyediakan tombol{" "}
                    <strong>Kirim ulang</strong>.
                  </p>
                </div>
              </section>
            )}

            {/* 2. Membuat & Mengelola Kampanye */}
            {isMatch("kampanye") && (
              <section id="kampanye" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  2. Membuat &amp; Mengelola Kampanye
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  Setelah masuk ke <Link href="/dashboard" className="font-semibold text-[#C4B5FD] hover:underline">/dashboard</Link>, klik{" "}
                  <strong>Buat Kampanye</strong> (atau tombol <strong>+ Buat kampanye baru</strong> di pemilih kampanye sidebar):
                </p>
                <ul className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs sm:text-sm leading-relaxed text-slate-300">
                  <li>
                    <strong className="text-white">Total Anggaran (Rp):</strong> Total alokasi dana keseluruhan kampanye.
                  </li>
                  <li>
                    <strong className="text-white">Batas Rahasia / Secret Ceiling (Rp):</strong>{" "}
                    Plafon maksimal per kreator. Disimpan ketat di server dan{" "}
                    <strong>tidak pernah</strong> dikirim ke AI maupun halaman kreator.
                  </li>
                  <li>
                    <strong className="text-white">Target CPE (Rp):</strong> Batas biaya per interaksi (<em>Cost Per Engagement</em>)
                    untuk menghitung batas efektif otomatis.
                  </li>
                  <li>
                    <strong className="text-white">Deliverables &amp; Detail Kampanye:</strong>{" "}
                    Diatur melalui ringkasan kampanye, tab <strong>Aturan Negosiasi AI</strong> (ambang eskalasi 100%–300% &amp; benefit non-tunai), dan <strong>Pengaturan</strong> (kanal utama &amp; batas waktu tayang).
                  </li>
                </ul>
              </section>
            )}

            {/* 3. Alur Negosiasi Kreator */}
            {isMatch("negosiasi") && (
              <section id="negosiasi" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  3. Alur Negosiasi Kreator
                </h2>
                <ol className="space-y-4 text-xs sm:text-sm leading-relaxed text-slate-300">
                  <li className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-semibold text-white">1. Undang Kreator &amp; Bagikan Magic Link</p>
                    <p className="mt-1">
                      Klik <strong>Undang Kreator</strong> di ringkasan kampanye, masukkan handle (mis. <code>@kreator</code>), deliverable, dan brief singkat. Salin tautan <code>/negotiate/[token]</code> dan kirim ke kreator — kreator tidak perlu login.
                    </p>
                  </li>
                  <li className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-semibold text-white">2. Cara Kerja AI &amp; Counter-Offer</p>
                    <p className="mt-1">
                      Kreator mengklik <strong>Mulai Negosiasi</strong>, mengisi <strong>Nominal Penawaran (Rp)</strong> dan pesan chat. Sistem memeriksa pesan pra-LLM dari percobaan manipulasi, lalu mengevaluasi harga secara deterministik di luar AI:
                      jika di bawah batas efektif → status menjadi <strong>Menunggu Persetujuan</strong>; jika sedikit di atas batas → AI mengajukan <em>counter-offer</em> + benefit non-tunai; jika melampaui ambang eskalasi atau batas ronde → status menjadi <strong>Eskalasi</strong>.
                    </p>
                  </li>
                  <li className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-semibold text-white">3. Approve &amp; Reject (Keputusan Final Manusia)</p>
                    <p className="mt-1">
                      AI tidak pernah bisa mengunci kesepakatan sendiri. Brand Manager meninjau antrean lalu memilih <strong>Setujui Deal &amp; Terbitkan Kontrak</strong> (<code>AGREED</code>) atau <strong>Minta Revisi / Tolak</strong> (<code>NEGOTIATING</code> / <code>REJECTED</code>).
                    </p>
                  </li>
                </ol>
              </section>
            )}

            {/* 4. Notifikasi & Email */}
            {isMatch("notifikasi") && (
              <section id="notifikasi" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  4. Notifikasi &amp; Email
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed text-slate-300">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">Lonceng Notifikasi In-App</h3>
                    <p>
                      Ikon lonceng di header kanan atas memperbarui notifikasi setiap 30 detik.
                      Badge merah menunjukkan jumlah notifikasi belum dibaca. Klik item notifikasi untuk langsung melompat ke halaman terkait dan menandainya terbaca, atau klik{" "}
                      <strong>Tandai semua dibaca</strong>.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">Notifikasi Email Otomatis</h3>
                    <p>
                      Brand menerima email saat ada penawaran baru (dibatasi maksimal 1 email per 60 detik per sesi agar tidak spam), saat kreator menerima usulan trade-off, dan saat deal disetujui atau ditolak. Preferensi dapat diatur di menu <strong>Pengaturan</strong> kampanye.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 5. Pengaturan Profil & Keamanan */}
            {isMatch("profil-keamanan") && (
              <section id="profil-keamanan" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  5. Pengaturan Profil &amp; Keamanan
                </h2>
                <ul className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs sm:text-sm leading-relaxed text-slate-300">
                  <li>
                    <strong className="text-white">Edit Profil:</strong> Ubah nama lengkap Anda di bagian <em>Akun Saya</em> pada menu <strong>Pengaturan</strong> kampanye.
                  </li>
                  <li>
                    <strong className="text-white">Ganti Kata Sandi (Minimal 8 Karakter):</strong> Masukkan kata sandi saat ini dan kata sandi baru.{" "}
                    <span className="text-[#C4B5FD]">
                      Catatan khusus akun Google:
                    </span>{" "}
                    jika Anda mendaftar via Google dan belum memiliki kata sandi lokal, kolom <em>Kata Sandi Saat Ini</em> boleh dikosongkan untuk membuat kata sandi lokal pertama Anda.
                  </li>
                  <li>
                    <strong className="text-white">Daftar Akses Tim:</strong> Panel kanan di Pengaturan menampilkan peran tim dan hak akses persetujuan akhir / plafon anggaran.
                  </li>
                </ul>
              </section>
            )}

            {/* 6. HITL, Takeover & Audit Log */}
            {isMatch("hitl-audit") && (
              <section id="hitl-audit" className="scroll-mt-10 border-t border-white/10 pt-10 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  6. HITL, Takeover &amp; Audit Log
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm leading-relaxed text-slate-300">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">Antrean Persetujuan (HITL)</h3>
                    <p>
                      Menampilkan sesi berstatus <strong>Menunggu Persetujuan</strong> atau <strong>Eskalasi</strong> lengkap dengan proyeksi CPE, status plafon, dan tombol Setujui / Minta Revisi.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">Ambil Alih Chat (Takeover)</h3>
                    <p>
                      Gunakan saat kreator meminta syarat khusus atau negosiasi perlu sentuhan personal. Klik <strong>Ambil Alih Sesi</strong> untuk menjeda AI dan membalas langsung sebagai Brand Manager.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-white">Kontrak PDF &amp; Audit Log</h3>
                    <p>
                      Setelah deal berstatus <strong>Disetujui</strong>, ringkasan kontrak PDF resmi dapat diunduh dari menu <strong>Kontrak PDF</strong>. Semua pemeriksaan guardrail &amp; blokir injeksi tercatat di <strong>Audit Log</strong> dan dapat diekspor ke CSV.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 7. FAQ & Troubleshooting */}
            {isMatch("faq-troubleshooting") && (
              <section id="faq-troubleshooting" className="scroll-mt-10 border-t border-white/10 pt-10 pb-12 space-y-5">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                  7. FAQ &amp; Troubleshooting
                </h2>
                <div className="space-y-3">
                  {[
                    {
                      q: "Email verifikasi tidak masuk?",
                      a: "Periksa folder Spam/Promotions. Jika belum ada, klik tombol 'Kirim ulang' pada banner pengingat kuning di bagian atas dashboard (maksimal 3 permintaan per 15 menit).",
                    },
                    {
                      q: "Lupa kata sandi?",
                      a: "Klik 'Lupa kata sandi?' di halaman /masuk (/lupa-sandi), masukkan email Anda untuk menerima kode 6 digit yang berlaku 15 menit, lalu buat kata sandi baru.",
                    },
                    {
                      q: "Link negosiasi kreator menampilkan 'Tautan tidak valid'?",
                      a: "Pastikan seluruh token URL tersalin utuh tanpa spasi tambahan atau kampanye belum dihapus oleh tim Brand.",
                    },
                    {
                      q: "Dashboard menampilkan 'Tidak dapat terhubung ke server' / gagal memuat data?",
                      a: "Pastikan koneksi internet aktif dan server backend berjalan, lalu klik tombol 'Coba Lagi'. Jika sesi sudah berakhir, Anda akan diarahkan ulang ke halaman /masuk.",
                    },
                  ].map((item) => (
                    <div
                      key={item.q}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-1.5"
                    >
                      <h3 className="text-sm sm:text-base font-semibold text-white">
                        {item.q}
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
