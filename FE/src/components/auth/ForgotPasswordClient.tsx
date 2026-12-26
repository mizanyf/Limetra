'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import HeroThreeScene from '@/components/hero/HeroThreeScene';
import { apiFetch } from '@/lib/api';

type Step = 'request' | 'verify' | 'done';

export default function ForgotPasswordClient() {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!panelRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      panelRef.current,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform' },
    );
  }, [step]);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          res.status === 400 && typeof data.error === 'string' && data.error
            ? data.error
            : 'Gagal mengirim kode verifikasi. Silakan coba lagi.',
        );
        return;
      }

      setInfoMsg(
        typeof data.message === 'string' && data.message
          ? data.message
          : 'Jika email terdaftar, kode verifikasi 6 digit telah dikirim.',
      );
      setStep('verify');
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memperbarui kata sandi.');
        return;
      }

      setStep('done');
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:h-screen lg:overflow-hidden w-full grid-cols-1 lg:grid-cols-12 bg-white font-sans">
      {/* Left dark brand panel */}
      <aside className="relative hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:col-span-5 flex-col justify-between overflow-hidden bg-[#090514] p-10 xl:p-12 text-white">
        <HeroThreeScene scrollProgress={0} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_20%_15%,rgba(124,58,237,0.22),transparent_70%),radial-gradient(ellipse_55%_45%_at_85%_85%,rgba(45,212,191,0.14),transparent_70%)]"
        />

        <div className="relative z-10">
          <Link
            href="/"
            aria-label="Limetra"
            className="inline-flex h-12 items-center overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              className="h-[78px] w-auto max-w-none shrink-0 object-contain"
            />
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <blockquote className="text-2xl xl:text-[26px] font-semibold leading-[1.35] tracking-[-0.02em] text-white">
            &ldquo;Kami mengirimkan kode verifikasi 6 digit langsung ke email Anda
            untuk menjaga keamanan akun.&rdquo;
          </blockquote>
          <div className="mt-5">
            <p className="text-sm font-semibold text-white">Keamanan Limetra</p>
            <p className="text-xs text-slate-300 mt-0.5">
              Verifikasi Email · Berlaku 15 menit
            </p>
          </div>
        </div>
      </aside>

      {/* Right form panel */}
      <main className="flex lg:col-span-7 flex-col justify-center px-6 py-10 sm:px-10 lg:overflow-y-auto">
        <div className="mb-10 flex justify-center lg:hidden">
          <Link
            href="/"
            aria-label="Limetra"
            className="inline-flex h-11 items-center overflow-hidden rounded-lg bg-[#090514] px-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              className="h-[68px] w-auto max-w-none shrink-0 object-contain"
            />
          </Link>
        </div>

        <div ref={panelRef} className="mx-auto w-full max-w-[400px]">
          <Link
            href="/masuk"
            className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#090514]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke halaman masuk</span>
          </Link>

          {step === 'request' && (
            <>
              <div className="mb-7">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#090514]">
                  Lupa kata sandi?
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  Masukkan email akun Limetra Anda. Kami akan mengirimkan kode
                  verifikasi 6 digit untuk mengatur ulang kata sandi.
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="forgot-email"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Email terdaftar
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@perusahaan.com"
                    className="mt-0.5 w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#090514] text-sm font-semibold text-white transition-colors hover:bg-[#1a1230] disabled:opacity-60"
                >
                  {loading ? 'Mengirim kode...' : 'Kirim kode verifikasi'}
                </button>
              </form>
            </>
          )}

          {step === 'verify' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#090514]">
                  Verifikasi email &amp; reset sandi
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  {infoMsg || `Masukkan kode 6 digit yang dikirim ke ${email}.`}
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="reset-code"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Kode verifikasi (6 digit)
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="\d{6}"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="mt-0.5 w-full bg-transparent font-mono text-base tracking-[0.25em] text-[#090514] placeholder:text-slate-300 focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="reset-new-password"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Kata sandi baru
                  </label>
                  <div className="mt-0.5 flex items-center gap-2">
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center -my-2 -mr-2 rounded-lg text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Ulangi kata sandi baru
                  </label>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang kata sandi baru"
                    className="mt-0.5 w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#090514] text-sm font-semibold text-white transition-colors hover:bg-[#1a1230] disabled:opacity-60"
                >
                  {loading ? 'Menyimpan...' : 'Simpan kata sandi baru'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setErrorMsg(null);
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-center py-2 text-center text-xs font-medium text-slate-500 hover:text-[#090514]"
                >
                  Ganti email atau kirim ulang kode
                </button>
              </form>
            </>
          )}

          {step === 'done' && (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#090514]">
                Kata sandi berhasil diperbarui
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Sekarang Anda dapat masuk ke akun Limetra menggunakan kata sandi
                baru Anda.
              </p>
              <Link
                href="/masuk"
                className="mt-7 flex h-12 w-full items-center justify-center rounded-full bg-[#090514] text-sm font-semibold text-white transition-colors hover:bg-[#1a1230]"
              >
                Masuk sekarang
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
