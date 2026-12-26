"use client";

import { ErrorView } from "@/components/ErrorView";

export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          backgroundColor: "#090514",
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
        className="min-h-screen bg-[#090514] text-white antialiased"
      >
        <ErrorView
          code="500"
          title="Terjadi Kesalahan"
          description="Halaman ini mengalami gangguan sementara. Silakan coba lagi atau kembali ke beranda."
          onRetry={() => reset()}
          retryLabel="Coba Lagi"
          homeLabel="Kembali ke Beranda"
          withThreeBackdrop={false}
        />
      </body>
    </html>
  );
}
