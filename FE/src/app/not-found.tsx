import Link from 'next/link';
import HeroThreeScene from '@/components/hero/HeroThreeScene';

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090514] px-6 py-20 text-center text-white">
      {/* Same Three.js particle wave backdrop as the jumbotron */}
      <HeroThreeScene scrollProgress={0} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_20%,rgba(124,58,237,0.16),transparent_70%),radial-gradient(ellipse_45%_40%_at_80%_85%,rgba(45,212,191,0.09),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center">
        {/* Three bold white squircle tiles: 4 0 4 */}
        <div
          aria-label="404"
          className="flex items-center justify-center gap-3 sm:gap-5"
        >
          {['4', '0', '4'].map((digit, i) => (
            <span
              key={i}
              className="flex h-24 w-24 sm:h-36 sm:w-36 items-center justify-center rounded-[1.75rem] sm:rounded-[2.5rem] bg-white text-5xl sm:text-7xl font-extrabold tracking-tight text-[#090514] select-none"
            >
              {digit}
            </span>
          ))}
        </div>

        <h1 className="mt-8 sm:mt-10 text-3xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] text-white leading-tight sm:whitespace-nowrap">
          Halaman Tidak Ditemukan
        </h1>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300 lg:whitespace-nowrap">
          Halaman yang Anda cari sudah dihapus, dipindahkan, atau memang belum pernah ada.
        </p>

        <div className="mt-9">
          <Link
            href="/"
            className="inline-flex min-w-[200px] items-center justify-center rounded-xl bg-white px-8 py-3.5 text-sm sm:text-[15px] font-bold text-[#090514] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090514]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
