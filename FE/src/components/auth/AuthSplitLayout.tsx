'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { Eye, EyeOff } from 'lucide-react';
import HeroThreeScene from '@/components/hero/HeroThreeScene';
import { apiFetch } from '@/lib/api';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { useGoogleLogin } from '@react-oauth/google';

interface AuthSplitLayoutProps {
  mode: 'login' | 'register';
}

function getRoleDestination(role: string, rawNext: string | null) {
  const safeNext =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')
      ? rawNext
      : null;

  if (role === 'admin') {
    if (safeNext && safeNext.startsWith('/admin')) return safeNext;
    return '/admin';
  }

  const isBlockedCampaignPath =
    safeNext !== null &&
    /^\/dashboard\/campaigns\/(demo|new)(?:[/?#]|$)/i.test(safeNext);

  if (
    safeNext &&
    safeNext.startsWith('/dashboard') &&
    !isBlockedCampaignPath
  ) {
    return safeNext;
  }
  return '/dashboard';
}

export default function AuthSplitLayout({ mode }: AuthSplitLayoutProps) {
  const router = useRouter();
  const isLogin = mode === 'login';

  const [fullName, setFullName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const formPanelRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!formPanelRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        formPanelRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform' },
      );
    });
    return () => ctx.revert();
  }, [mode]);

  useEffect(() => {
    if ((!errorMsg && !successMsg) || !alertRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.fromTo(
      alertRef.current,
      { opacity: 0, y: -6 },
      { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'transform' },
    );
  }, [errorMsg, successMsg]);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  // Redirect already authenticated users away from /masuk & /daftar
  useEffect(() => {
    let active = true;
    const stored =
      localStorage.getItem('limetra_token') || sessionStorage.getItem('limetra_token');
    if (!stored) return;

    apiFetch('/api/auth/me')
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (data?.user?.role) {
          const nextParam = new URLSearchParams(window.location.search).get('next');
          router.replace(getRoleDestination(data.user.role, nextParam));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin
        ? { email, password, remember }
        : { fullName, brandName, email, password };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Terjadi kesalahan. Silakan coba lagi.');
        return;
      }

      if (data.token) {
        if (isLogin && !remember) {
          sessionStorage.setItem('limetra_token', data.token);
          localStorage.removeItem('limetra_token');
        } else {
          localStorage.setItem('limetra_token', data.token);
          sessionStorage.removeItem('limetra_token');
        }
      }

      const nextParam = new URLSearchParams(window.location.search).get('next');
      const destination = getRoleDestination(data.user.role, nextParam);

      setSuccessMsg(
        isLogin
          ? `Berhasil masuk sebagai ${data.user.fullName}. Mengalihkan...`
          : `Akun ${data.user.fullName} berhasil dibuat. Mengalihkan...`,
      );
      router.replace(destination);
      router.refresh();
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:h-screen lg:overflow-hidden w-full grid-cols-1 lg:grid-cols-12 bg-white font-sans">
      {/* Left dark brand panel (Limetra default theme) */}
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
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              className="h-[78px] w-auto max-w-none shrink-0 object-contain"
            />
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <blockquote className="text-2xl xl:text-[26px] font-semibold leading-[1.35] tracking-[-0.02em] text-white">
            &ldquo;Negosiasi harga kreator jadi lebih cepat tanpa pernah melewati
            batas anggaran tim.&rdquo;
          </blockquote>
          <div className="mt-5">
            <p className="text-sm font-semibold text-white">Tim Limetra</p>
            <p className="text-xs text-slate-300 mt-0.5">
              Guardrail Finansial · Tech League 2026
            </p>
          </div>
        </div>
      </aside>

      {/* Right crisp white form panel */}
      <main className="flex lg:col-span-7 flex-col justify-center px-6 py-10 sm:px-10 lg:overflow-y-auto lg:py-6">
        {/* Mobile-only compact logo */}
        <div className="mb-10 flex justify-center lg:hidden">
          <Link
            href="/"
            aria-label="Limetra"
            className="inline-flex h-11 items-center overflow-hidden rounded-lg bg-[#090514] px-3"
          >
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              className="h-[68px] w-auto max-w-none shrink-0 object-contain"
            />
          </Link>
        </div>

        <div ref={formPanelRef} className="mx-auto w-full max-w-[400px]">
          <div className={isLogin ? 'mb-8 text-center' : 'mb-5 text-center'}>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#090514]">
              {isLogin ? 'Selamat datang di Limetra' : 'Buat akun Limetra'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {isLogin
                ? 'Masuk untuk mengelola negosiasi rate card dan batas anggaran campaign Anda.'
                : 'Mulai negosiasi harga kreator otomatis yang tetap sesuai budget tim.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className={isLogin ? 'space-y-4' : 'space-y-3'}>
            {!isLogin && (
              <>
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="auth-fullname"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="auth-fullname"
                    name="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-0.5 w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
                  <label
                    htmlFor="auth-brand"
                    className="block text-[11px] font-medium text-slate-500"
                  >
                    Nama brand atau agensi
                  </label>
                  <input
                    id="auth-brand"
                    name="brandName"
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Studio Kreatif Nusantara"
                    className="mt-0.5 w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
              <label
                htmlFor="auth-email"
                className="block text-[11px] font-medium text-slate-500"
              >
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@perusahaan.com"
                className="mt-0.5 w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-all focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15">
              <label
                htmlFor="auth-password"
                className="block text-[11px] font-medium text-slate-500"
              >
                Kata sandi
              </label>
              <div className="mt-0.5 flex items-center gap-2">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full bg-transparent text-sm text-[#090514] placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center -my-2 -mr-2 rounded-lg text-slate-400 transition-colors hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isLogin && (
              <div className="space-y-3.5 pt-0.5">
                <div>
                  <Link
                    href="/lupa-sandi"
                    className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B21B6]"
                  >
                    Lupa kata sandi?
                  </Link>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Ingat detail masuk saya
                  </span>
                  <ToggleSwitch
                    checked={remember}
                    onChange={setRemember}
                    aria-label="Ingat detail masuk saya"
                    checkedColor="bg-[#6D28D9]"
                    uncheckedColor="bg-slate-200"
                    className="border-none"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <p
                ref={alertRef}
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700"
              >
                {errorMsg}
              </p>
            )}

            {successMsg && (
              <p
                ref={alertRef}
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-700"
              >
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#090514] text-sm font-semibold text-white transition-colors hover:bg-[#1a1230] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]/50 focus-visible:ring-offset-2"
            >
              {loading ? 'Memproses...' : isLogin ? 'Masuk' : 'Daftar sekarang'}
            </button>
          </form>

          {/* OR divider */}
          <div className={isLogin ? 'my-6 flex items-center gap-3' : 'my-4 flex items-center gap-3'}>
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              atau
            </span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          {googleClientId && (
            <GoogleLoginButton
              onError={() =>
                setErrorMsg("Login dengan Google gagal. Silakan coba kembali.")
              }
              loading={loading}
              isLogin={isLogin}
            />
          )}

          {!googleClientId && (
            <p className="text-[11px] text-[#526075] mb-2">
              Login dengan Google belum dikonfigurasi. Gunakan email dan kata sandi.
            </p>
          )}

          <p className={isLogin ? 'mt-5 text-center text-xs text-slate-500' : 'mt-4 text-center text-xs text-slate-500'}>
            {isLogin ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
            <Link
              href={isLogin ? '/daftar' : '/masuk'}
              className="inline-flex min-h-[44px] items-center px-1 align-middle font-semibold text-[#6D28D9] transition-colors hover:text-[#5B21B6]"
            >
              {isLogin ? 'Daftar' : 'Masuk'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function GoogleLoginButton({
  onError,
  loading,
  isLogin,
}: {
  onError: () => void;
  loading: boolean;
  isLogin: boolean;
}) {
  const router = useRouter();

  const googleLogin = useGoogleLogin({
    onSuccess: async (response: any) => {
      await handleGoogleSuccess(response.credential);
    },
    onError,
  });

  async function handleGoogleSuccess(credential: string) {
    try {
      const res = await apiFetch("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onError();
        return;
      }
      if (data.token) {
        localStorage.setItem("limetra_token", data.token);
        sessionStorage.removeItem("limetra_token");
      }
      const nextParam = new URLSearchParams(window.location.search).get("next");
      const destination = getRoleDestination(data.user.role, nextParam);
      router.replace(destination);
      router.refresh();
    } catch {
      onError();
    }
  }

  return (
    <button
      type="button"
      onClick={() => googleLogin()}
      disabled={loading}
      className="flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-slate-200 bg-slate-50 text-sm font-semibold text-[#090514] transition-colors hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4.5 w-4.5">
        <path
          fill="#4285F4"
          d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
        />
      </svg>
      <span>
        {isLogin ? 'Lanjutkan dengan Google' : 'Daftar dengan Google'}
      </span>
    </button>
  );
}
