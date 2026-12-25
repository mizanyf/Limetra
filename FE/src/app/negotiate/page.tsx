import Link from "next/link";
import Image from "next/image";

export default function KreatorIndexRedirect() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#0E0B18] via-[#1A0F2E] to-[#0E0B18] text-white">
      <header className="border-b border-white/[0.08] bg-[#0E0B18]/80 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
            <Image
              src="/LogoLimetra.svg"
              alt=""
              width={23}
              height={28}
              unoptimized
              priority
              className="h-7 w-auto"
            />
            <span className="text-sm font-semibold tracking-tight">
              Limetra Kreator
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold mb-3">
            Link Negosiasi Tidak Valid
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Mohon gunakan link yang dikirimkan oleh Brand melalui email atau
            WhatsApp.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-violet-600 hover:bg-violet-700 text-sm font-semibold transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    </div>
  );
}
