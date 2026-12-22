'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface Section {
  id: string;
  label: string;
}

const SECTIONS: Section[] = [
  { id: 'memulai', label: 'Memulai' },
  { id: 'panduan-brand', label: 'Panduan Brand' },
  { id: 'panduan-kreator', label: 'Panduan Kreator' },
  { id: 'panduan-admin', label: 'Panduan Admin' },
  { id: 'keamanan', label: 'Keamanan & Privasi' },
  { id: 'faq', label: 'Tanya Jawab' },
];

export default function DocsClient() {
  const [activeId, setActiveId] = useState<string>('memulai');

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
      { rootMargin: '-15% 0px -65% 0px', threshold: 0.05 },
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* Main Docs Layout */}
      <div className="mx-auto w-full max-w-[1264px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Sidebar */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-12">
              <Link
                href="/"
                className="mb-8 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-500 transition-colors hover:text-[#090514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </Link>

              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                Panduan Penggunaan
              </p>
              <nav
                aria-label="Daftar isi panduan"
                className="flex gap-4 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0 lg:border-l lg:border-slate-200"
              >
                {SECTIONS.map((sec) => {
                  const isActive = activeId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`shrink-0 cursor-pointer whitespace-nowrap py-1.5 lg:py-2 lg:pl-4 lg:-ml-px lg:border-l-2 text-left text-sm transition-colors ${
                        isActive
                          ? 'font-semibold text-[#090514] border-b-2 border-[#6D28D9] lg:border-b-0 lg:border-l-[#6D28D9]'
                          : 'font-normal text-slate-500 border-b-2 border-transparent lg:border-b-0 lg:border-l-transparent hover:text-[#090514] lg:hover:border-l-slate-300'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Content */}
          <article className="lg:col-span-9 max-w-3xl space-y-16">
            {/* Memulai */}
            <section id="memulai" className="scroll-mt-28">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#6D28D9]">
                Panduan Penggunaan
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#090514]">
                Cara Menggunakan Limetra
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Limetra membantu tim brand dan agensi menawar harga kreator
                dengan lebih cepat tanpa pernah melewati batas anggaran. Anda
                cukup menentukan batas budget, biarkan AI menjalankan negosiasi
                awal, lalu klik <strong>Setujui</strong> saat harganya sudah pas.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    step: 'Langkah 1',
                    title: 'Atur batas budget',
                    desc: 'Tentukan anggaran maksimal (rahasia) dan target konten yang dibutuhkan.',
                  },
                  {
                    step: 'Langkah 2',
                    title: 'AI negosiasi otomatis',
                    desc: 'Kirim link ke kreator; AI akan membalas dan menawar sesuai batas Anda.',
                  },
                  {
                    step: 'Langkah 3',
                    title: 'Tim tinggal setujui',
                    desc: 'Deal baru sah setelah Anda periksa ringkasannya dan mengeklik setuju.',
                  },
                ].map((item) => (
                  <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9]">
                      {item.step}
                    </p>
                    <h2 className="mt-1.5 text-sm font-semibold text-[#090514]">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Panduan Brand */}
            <section id="panduan-brand" className="scroll-mt-28 border-t border-slate-200 pt-12">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#090514]">
                Panduan untuk Tim Brand &amp; Agensi
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                Ikuti langkah berikut untuk mulai menjalankan negosiasi pertama Anda:
              </p>

              <ol className="mt-6 space-y-5 text-sm sm:text-base leading-relaxed text-slate-600">
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#090514] text-xs font-bold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#090514]">Daftar atau masuk ke akun</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Buka halaman{' '}
                      <Link href="/daftar" className="font-semibold text-[#6D28D9] hover:underline">
                        Daftar
                      </Link>{' '}
                      jika belum memiliki akun, atau langsung{' '}
                      <Link href="/masuk" className="font-semibold text-[#6D28D9] hover:underline">
                        Masuk
                      </Link>{' '}
                      menggunakan email dan kata sandi Anda.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#090514] text-xs font-bold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#090514]">Buat campaign &amp; isi batas budget</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Tentukan nama campaign, daftar konten yang diinginkan (misalnya 1 Reels dan 2 Story),
                      serta batas anggaran maksimal. Angka ini disimpan secara rahasia dan tidak pernah
                      diperlihatkan kepada kreator.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#090514] text-xs font-bold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#090514]">Kirim tautan negosiasi ke kreator</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Salin tautan khusus (<em>magic link</em>) lalu kirimkan lewat WhatsApp atau email ke kreator.
                      Mereka tidak perlu membuat akun atau mengingat password.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#090514] text-xs font-bold text-white">
                    4
                  </span>
                  <div>
                    <p className="font-semibold text-[#090514]">Tinjau &amp; setujui kesepakatan akhir</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Saat penawaran sudah cocok atau masuk batas anggaran, statusnya berubah menjadi{' '}
                      <strong>Menunggu Persetujuan</strong>. Periksa rincian harga dan bonus konten, lalu klik{' '}
                      <strong>Setujui</strong> untuk mengunci deal dan mengunduh ringkasan kontrak PDF.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {/* Panduan Kreator */}
            <section id="panduan-kreator" className="scroll-mt-28 border-t border-slate-200 pt-12">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#090514]">
                Panduan untuk Kreator
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                Sebagai kreator, Anda tidak perlu mendaftar atau login ke Limetra.
              </p>
              <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-sm leading-relaxed text-slate-700">
                <p>
                  <strong>1. Buka tautan dari brand</strong> langsung dari WhatsApp atau email Anda.
                </p>
                <p>
                  <strong>2. Ajukan atau balas harga</strong> sesuai <em>rate card</em> Anda dengan bahasa santai seperti chat biasa.
                </p>
                <p>
                  <strong>3. Pertimbangkan opsi tukar nilai</strong> jika ditawarkan (misalnya penyesuaian jumlah Story atau durasi hak tayang).
                </p>
                <p>
                  <strong>4. Tunggu konfirmasi tim brand.</strong> Begitu disetujui oleh manajer brand, kesepakatan resmi dinyatakan final.
                </p>
              </div>
            </section>

            {/* Panduan Admin */}
            <section id="panduan-admin" className="scroll-mt-28 border-t border-slate-200 pt-12">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#090514]">
                Panduan untuk Super Admin
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                Akses admin bersifat internal (tidak melalui halaman daftar umum) dan digunakan untuk menjaga keamanan seluruh sistem.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-5">
                  <h3 className="text-sm font-semibold text-[#090514]">Pantau catatan keamanan</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Lihat riwayat pesan mencurigakan atau percobaan memancing batas anggaran yang otomatis diblokir sistem.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-5">
                  <h3 className="text-sm font-semibold text-[#090514]">Tombol darurat AI</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Hentikan seluruh aktivitas balasan AI seketika jika ditemukan anomali atau saat tim ingin mengambil alih penuh.
                  </p>
                </div>
              </div>
            </section>

            {/* Keamanan & Privasi */}
            <section id="keamanan" className="scroll-mt-28 border-t border-slate-200 pt-12">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#090514]">
                Keamanan &amp; Privasi
              </h2>
              <ul className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200 text-sm sm:text-base">
                <li className="py-4">
                  <p className="font-semibold text-[#090514]">Batas budget selalu dirahasiakan</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Nominal maksimal Anda dipisahkan dari halaman kreator sehingga tidak bisa dilihat maupun dipancing keluar lewat chat.
                  </p>
                </li>
                <li className="py-4">
                  <p className="font-semibold text-[#090514]">Angka tidak pernah ditebak AI</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Setiap penawaran selalu dihitung ulang oleh sistem di luar AI sebelum dikirim ke kreator.
                  </p>
                </li>
                <li className="py-4">
                  <p className="font-semibold text-[#090514]">Tidak ada deal tanpa izin manusia</p>
                  <p className="mt-1 text-sm text-slate-600">
                    AI berhenti di tahap usulan; persetujuan resmi hanya bisa dilakukan oleh tim brand Anda.
                  </p>
                </li>
              </ul>
            </section>

            {/* FAQ */}
            <section id="faq" className="scroll-mt-28 border-t border-slate-200 pt-12">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#090514]">
                Pertanyaan Umum (FAQ)
              </h2>
              <div className="mt-6 space-y-4">
                {[
                  {
                    q: 'Apakah kreator harus membuat akun dulu?',
                    a: 'Tidak. Kreator cukup membuka tautan khusus yang dikirimkan oleh tim brand dan bisa langsung membalas penawaran.',
                  },
                  {
                    q: 'Bagaimana jika harga kreator jauh di atas budget saya?',
                    a: 'Sistem akan mencoba menawarkan opsi tukar nilai tanpa menambah kas. Jika tetap buntu, negosiasi berhenti otomatis dan diserahkan ke manajer tim Anda.',
                  },
                  {
                    q: 'Apakah AI bisa langsung menyetujui harga?',
                    a: 'Tidak bisa. Semua kesepakatan wajib disetujui secara manual oleh tim brand sebelum menjadi kontrak resmi.',
                  },
                  {
                    q: 'Di mana saya bisa melihat tim di balik Limetra?',
                    a: 'Anda dapat mengunjungi halaman Tentang Kami untuk melihat profil Tim Izin Kompe dari Universitas Brawijaya.',
                  },
                ].map((item) => (
                  <div key={item.q} className="rounded-xl border border-slate-200 p-5">
                    <h3 className="text-sm sm:text-base font-semibold text-[#090514]">
                      {item.q}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
