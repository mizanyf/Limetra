import Link from 'next/link';
import HeroThreeScene from '@/components/hero/HeroThreeScene';

const TEAM_MEMBERS = [
  {
    name: 'Mochammad Al Mizan Ya Hafidl',
    role: 'Leader & Front End',
    roleColor: '#6D28D9',
    affiliation: 'D3 Teknologi Informasi · Universitas Brawijaya',
    photo: '/images/team/member-2.png',
    githubHandle: '@mizanyf',
    githubUrl: 'https://github.com/mizanyf',
  },
  {
    name: 'Daffa Ahmad Al Attas',
    role: 'Member & Back End',
    roleColor: '#0F766E',
    affiliation: 'D3 Teknologi Informasi · Universitas Brawijaya',
    photo: '/images/team/member-1.png',
    githubHandle: '@znlumins',
    githubUrl: 'https://github.com/znlumins',
  },
];

const NAV_LINKS = [
  { label: 'Fitur', href: '/#fitur' },
  { label: 'Keamanan', href: '/#keamanan' },
  { label: 'Peran', href: '/#peran' },
  { label: 'Cara Kerja', href: '/#cara-kerja' },
];

export default function TentangKamiPage() {
  return (
    <div className="min-h-screen bg-[#090514] text-white font-sans flex flex-col">
      {/* Header matching landing page */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090514]/85 backdrop-blur-md">
        <div className="relative mx-auto flex h-18 max-w-[1264px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="Limetra"
            className="inline-flex h-12 md:h-14 items-center overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              className="h-[72px] md:h-[88px] w-auto max-w-none shrink-0 object-contain"
            />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 md:flex md:absolute md:left-1/2 md:-translate-x-1/2"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative py-2 text-[13px] font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/tentang-kami"
              aria-current="page"
              className="relative py-2 text-[13px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded"
            >
              Tentang Kami
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 bottom-0.5 h-[2px] rounded-full bg-white"
              />
            </Link>
          </nav>

          <div className="flex items-center">
            <Link
              href="/masuk"
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] bg-white px-5 text-[13px] font-bold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Masuk
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Compact dark hero with Three.js wave */}
        <section className="relative overflow-hidden bg-[#090514] pt-16 pb-20 sm:pt-20 sm:pb-24 text-center">
          <HeroThreeScene scrollProgress={0} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_20%,rgba(124,58,237,0.18),transparent_70%),radial-gradient(ellipse_40%_35%_at_80%_80%,rgba(45,212,191,0.10),transparent_70%)]"
          />

          <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
              Tim Izin Kompe · Tech League 2026
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.025em] leading-[1.1] text-white">
              Di balik Limetra
            </h1>
            <p className="mt-5 mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              Kami membangun Limetra di Universitas Brawijaya untuk membantu tim
              brand menegosiasikan rate card kreator lebih cepat, tanpa khawatir
              melewati batas anggaran.
            </p>
          </div>
        </section>

        {/* Clean white team section */}
        <section className="relative z-20 -mt-8 rounded-t-[2rem] sm:rounded-t-[2.5rem] bg-white py-20 sm:py-24 text-[#0F172A]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                Anggota Tim
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#0F172A]">
                Tim Izin Kompe
              </h2>
            </div>

            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-8 sm:grid-cols-2">
              {TEAM_MEMBERS.map((member) => (
                <article
                  key={member.name}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
                >
                  <div className="aspect-[4/4.2] w-full overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-100/90 px-4 pt-6 flex items-end justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="h-full w-auto max-w-full object-contain object-bottom"
                    />
                  </div>

                  <div className="p-6">
                    <p
                      className="text-xs font-semibold tracking-wide"
                      style={{ color: member.roleColor }}
                    >
                      {member.role}
                    </p>
                    <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#0F172A]">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {member.affiliation}
                    </p>

                    <a
                      href={member.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="h-3.5 w-3.5 fill-current"
                      >
                        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                      </svg>
                      <span>{member.githubHandle}</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>

            {/* Editorial mission strip */}
            <div className="mt-20 grid grid-cols-1 gap-6 border-t border-slate-200 pt-12 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                  Tentang Proyek
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-snug text-[#0F172A]">
                  Mengapa kami membangun Limetra
                </h2>
              </div>
              <div className="lg:col-span-7 space-y-4 text-sm sm:text-base leading-relaxed text-slate-600">
                <p>
                  Negosiasi harga dengan banyak kreator sekaligus sering memakan
                  waktu dan rawan melewati batas anggaran campaign. Di sisi lain,
                  menyerahkan keputusan angka sepenuhnya kepada AI justru
                  membuka risiko salah hitung maupun kebocoran plafon internal.
                </p>
                <p>
                  Limetra menggabungkan kecepatan negosiasi AI dengan lapisan
                  validasi matematis di luar model bahasa serta gerbang
                  persetujuan manusia, sehingga setiap kesepakatan tetap aman,
                  transparan, dan sepenuhnya di kendali tim brand.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Dark editorial footer matching landing page */}
      <footer className="relative overflow-hidden bg-[#090D1F] border-t border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:96px_96px]"
        />

        <div className="relative z-10 mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-10">
            <div className="flex items-start gap-6 sm:gap-10 max-w-xl">
              <div
                aria-hidden="true"
                className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-gradient-to-br from-[#8B5CF6] via-[#67E8F9] to-[#2DD4BF] p-1.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/limetra-l-white.png"
                  alt=""
                  className="h-full w-full object-contain translate-x-[1px] -translate-y-[0.5px]"
                />
              </div>
              <div className="space-y-4">
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                  Di Limetra, kami membantu tim brand menegosiasikan rate card
                  kreator secara otomatis tanpa melewati batas anggaran. Keputusan
                  akhir selalu berada di tangan manusia.
                </p>
                <p className="text-xs text-slate-400">
                  © 2026 Limetra | Tim Izin Kompe, Universitas Brawijaya | Tech League 2026
                </p>
              </div>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="flex flex-wrap sm:flex-col sm:items-end gap-x-5 gap-y-2.5 text-sm font-medium text-slate-400"
            >
              <Link href="/#fitur" className="hover:text-white transition-colors">
                Fitur
              </Link>
              <Link href="/#keamanan" className="hover:text-white transition-colors">
                Keamanan
              </Link>
              <Link href="/#peran" className="hover:text-white transition-colors">
                Peran
              </Link>
              <Link href="/#cara-kerja" className="hover:text-white transition-colors">
                Cara Kerja
              </Link>
              <Link href="/tentang-kami" className="hover:text-white transition-colors">
                Tentang Kami
              </Link>
              <Link href="/dokumentasi" className="hover:text-white transition-colors">
                Dokumentasi
              </Link>
            </nav>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative z-10 select-none overflow-hidden pt-4 sm:pt-6 -mb-[0.18em] text-center"
        >
          <span className="inline-block w-full bg-gradient-to-r from-[#8B5CF6]/85 via-[#2DD4BF]/85 to-[#8B5CF6]/85 bg-clip-text text-[22vw] lg:text-[21vw] font-bold leading-[0.82] tracking-[-0.04em] text-transparent">
            Limetra
          </span>
        </div>
      </footer>
    </div>
  );
}
