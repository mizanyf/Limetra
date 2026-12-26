"use client";

import { ErrorView } from "@/components/ErrorView";

export default function RouteError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      code="500"
      title="Terjadi Kesalahan"
      description="Halaman ini mengalami gangguan sementara. Silakan coba lagi atau kembali ke beranda."
      onRetry={() => reset()}
      retryLabel="Coba Lagi"
      homeLabel="Kembali ke Beranda"
    />
  );
}
