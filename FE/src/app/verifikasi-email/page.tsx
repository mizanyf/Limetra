"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";

function VerifikasiEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Token verifikasi tidak ditemukan.");
      return;
    }
    let active = true;
    async function verify() {
      try {
        const res = await apiFetch("/api/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok) {
          setStatus("success");
          setMessage(data.message || "Email berhasil diverifikasi.");
        } else {
          setStatus("error");
          setMessage(data.error || "Gagal memverifikasi email.");
        }
      } catch {
        if (!active) return;
        setStatus("error");
        setMessage("Tidak dapat terhubung ke server.");
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#090514] px-6">
      <div className="max-w-md w-full text-center text-white">
        {status === "loading" && (
          <>
            <h1 className="text-2xl font-bold mb-3">Memverifikasi Email...</h1>
            <p className="text-slate-300 text-sm">Mohon tunggu sebentar.</p>
          </>
        )}
        {status === "success" && (
          <>
            <h1 className="text-2xl font-bold mb-3 text-emerald-400">Email Terverifikasi</h1>
            <p className="text-slate-300 text-sm mb-6">{message}</p>
            <Link href="/masuk" className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-[10px] bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors">
              Masuk Sekarang
            </Link>
          </>
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (window.location.pathname === '/verifikasi-email') {
                setTimeout(() => { window.location.href = '/masuk'; }, 3000);
              }
            `,
          }}
        />
        {status === "error" && (
          <>
            <h1 className="text-2xl font-bold mb-3 text-rose-400">Verifikasi Gagal</h1>
            <p className="text-slate-300 text-sm mb-6">{message}</p>
            <Link href="/masuk" className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-[10px] border border-slate-600 text-sm font-semibold text-white hover:bg-slate-800 transition-colors">
              Kembali
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function VerifikasiEmailPage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center bg-[#090514] text-white"><p>Memuat...</p></main>}>
      <VerifikasiEmailContent />
    </Suspense>
  );
}