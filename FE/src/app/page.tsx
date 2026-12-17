"use client";

import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
  service: string;
  timestamp: string;
};

type ConnectionState =
  | { kind: "loading" }
  | { kind: "connected"; data: HealthResponse }
  | { kind: "error"; message: string };

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

export default function Home() {
  const [connection, setConnection] = useState<ConnectionState>({
    kind: "loading",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const res = await fetch(`${API_URL}/api/health`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data: HealthResponse = await res.json();
        setConnection({ kind: "connected", data });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "Tidak dapat terhubung";
        setConnection({ kind: "error", message });
      }
    }

    checkHealth();

    return () => controller.abort();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="w-full max-w-2xl space-y-8 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-10">
        <div className="space-y-3">
          <span className="inline-block rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 font-mono text-xs font-medium tracking-wide text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Tech League 2026
          </span>
          <h1 className="font-sans text-4xl font-semibold tracking-tight sm:text-5xl">
            Limetra
          </h1>
          <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
            Mitigasi Risiko Finansial dalam Negosiasi Rate Card Kreator melalui
            Agen AI Berbasis Guardrail Deterministik dan Human-in-the-Loop
          </p>
        </div>

        <div className="border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  connection.kind === "connected"
                    ? "bg-emerald-500"
                    : connection.kind === "error"
                      ? "bg-rose-500"
                      : "animate-pulse bg-amber-400"
                }`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium">
                {connection.kind === "loading" && "Memeriksa koneksi backend..."}
                {connection.kind === "connected" &&
                  `Backend terhubung (${connection.data.service})`}
                {connection.kind === "error" &&
                  `Backend tidak terhubung (${connection.message})`}
              </span>
            </div>

            <code className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              {API_URL}/api/health
            </code>
          </div>
        </div>
      </div>
    </main>
  );
}
