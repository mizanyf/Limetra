"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="bg-[#090514] min-h-screen flex items-center justify-center text-white">
        <div className="text-center px-6 py-20">
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight mb-4">
            Terjadi Kesalahan
          </h1>
          <p className="text-slate-300 text-lg mb-8">
            Halaman ini mengalami kesalahan yang tidak terduga. Silakan coba
            lagi atau kembali ke beranda.
          </p>
          <button
            onClick={() => reset()}
            className="min-h-[44px] px-6 py-3 rounded-[10px] bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 text-sm text-[#6D28D9] hover:text-[#5B21B6]"
          >
            <span>←</span> Kembali ke Beranda
          </Link>
        </div>
      </body>
    </html>
  );
}
