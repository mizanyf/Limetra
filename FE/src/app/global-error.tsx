"use client";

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
          <h1 className="text-4xl font-bold mb-3">Terjadi Kesalahan Fatal</h1>
          <p className="text-slate-300 mb-6">{error?.message || "Aplikasi mengalami error."}</p>
          <button
            onClick={() => reset()}
            className="min-h-[44px] px-6 py-3 rounded-[10px] bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </body>
    </html>
  );
}