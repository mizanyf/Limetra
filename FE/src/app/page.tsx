'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, Play, X } from 'lucide-react';
import VerticalStepperTimeline from '@/components/timeline/VerticalStepperTimeline';
import HeroThreeScene from '@/components/hero/HeroThreeScene';
import { apiFetch, clearStoredToken, getStoredToken } from '@/lib/api';

type NavKey = 'fitur' | 'keamanan' | 'peran' | 'cara-kerja';

const SECTION_LINKS: { key: NavKey; label: string; href: string }[] = [
  { key: 'fitur', label: 'Fitur', href: '#fitur' },
  { key: 'keamanan', label: 'Keamanan', href: '#keamanan' },
  { key: 'peran', label: 'Peran', href: '#peran' },
  { key: 'cara-kerja', label: 'Cara Kerja', href: '#cara-kerja' },
];

export default function LandingPage() {
  const [activeKey, setActiveKey] = useState<NavKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroScroll, setHeroScroll] = useState(0);
  const [dashboardHref, setDashboardHref] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) return;

    apiFetch('/api/auth/me')
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          clearStoredToken();
          setDashboardHref(null);
          return;
        }
        const data = await res.json();
        const role = data?.user?.role;
        setDashboardHref(
          role === 'admin' ? '/admin' : '/dashboard'
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const navIndicatorRef = useRef<HTMLSpanElement>(null);
  const navLinkRefs = useRef<Partial<Record<NavKey, HTMLAnchorElement | null>>>({});

  useEffect(() => {
    const indicator = navIndicatorRef.current;
    if (!indicator) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!activeKey) {
      if (prefersReducedMotion) {
        gsap.set(indicator, { opacity: 0, scaleX: 0.6 });
      } else {
        gsap.to(indicator, { opacity: 0, scaleX: 0.6, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
      }
      return;
    }

    const activeEl = navLinkRefs.current[activeKey];
    if (!activeEl) return;

    const target = {
      x: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      opacity: 1,
      scaleX: 1,
    };

    if (prefersReducedMotion) {
      gsap.set(indicator, target);
    } else {
      gsap.to(indicator, {
        ...target,
        duration: 0.36,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }, [activeKey]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !pageRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const revealGroups = [
        { selector: '.gsap-fitur-card', trigger: '#fitur', stagger: 0.07, y: 24 },
        { selector: '.gsap-keamanan-row', trigger: '#keamanan', stagger: 0.08, y: 20 },
        { selector: '.gsap-peran-card', trigger: '#peran', stagger: 0.08, y: 24 },
      ];

      revealGroups.forEach(({ selector, trigger, stagger, y }) => {
        gsap.from(selector, {
          y,
          opacity: 0,
          duration: 0.6,
          stagger,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger,
            start: 'top 80%',
            once: true,
          },
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!mobileOpen || !mobileNavRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.fromTo(
      mobileNavRef.current,
      { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', clearProps: 'transform' },
    );
  }, [mobileOpen]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId: number | null = null;

    const handleScroll = () => {
      const sections = ['fitur', 'keamanan', 'peran', 'cara-kerja'] as NavKey[];
      let current: NavKey | null = null;
      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom > 100) {
            current = section;
            break;
          }
        }
      }
      setActiveKey(current);
      setScrolled(window.scrollY > 10);

      if (!prefersReducedMotion) {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          const hero = document.getElementById('beranda');
          const height = hero?.offsetHeight || 800;
          const progress = Math.min(Math.max(window.scrollY / height, 0), 1);
          setHeroScroll(progress);
        });
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleNavClick = (href: string) => {
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      setMobileOpen(false);
    }
  };

  return (
    <div ref={pageRef} className="min-h-full bg-[#090514] text-text-main font-sans">
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
          scrolled
            ? 'border-white/10 bg-[#090514]/90'
            : 'border-transparent bg-[#090514]/60'
        }`}
      >
        <div className="relative mx-auto flex h-18 max-w-[1264px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setMobileOpen(false);
            }}
            aria-label="Limetra"
            className="inline-flex h-12 md:h-14 items-center overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
          >
            <Image
              src="/LogoLimetra.png"
              alt="Limetra"
              width={1344}
              height={756}
              priority
              sizes="160px"
              className="h-[72px] md:h-[88px] w-auto max-w-none shrink-0 object-contain"
            />
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 md:flex md:absolute md:left-1/2 md:-translate-x-1/2"
          >
            <span
              ref={navIndicatorRef}
              data-nav-indicator="true"
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute left-0 bottom-0.5 h-[2px] rounded-full bg-white origin-center"
            />
            {SECTION_LINKS.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <a
                  key={item.key}
                  ref={(el) => {
                    navLinkRefs.current[item.key] = el;
                  }}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.href);
                  }}
                  className={`relative py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                    isActive ? 'font-semibold text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href="/tentang-kami"
              className="relative py-2 text-[13px] font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
            >
              Tentang Kami
            </a>
          </nav>

          <div className="hidden items-center md:flex">
            <a
              href={dashboardHref ?? '/masuk'}
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] bg-white px-5 text-[13px] font-bold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {dashboardHref ? 'Dashboard Saya' : 'Masuk'}
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-landing-nav"
            aria-label={
              mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div
            ref={mobileNavRef}
            id="mobile-landing-nav"
            className="border-t border-white/10 bg-[#0E0720]/95 px-4 pt-3 pb-5 backdrop-blur-lg md:hidden"
          >
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
              {SECTION_LINKS.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <a
                    key={item.key}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.href);
                    }}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                      isActive
                        ? 'font-bold text-white'
                        : 'font-medium text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="h-1 w-6 rounded-full bg-white"
                      />
                    )}
                  </a>
                );
              })}
              <a
                href="/tentang-kami"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:text-white"
              >
                <span>Tentang Kami</span>
              </a>
            </nav>

            <div className="mt-4 border-t border-white/10 pt-4">
              <a
                href={dashboardHref ?? '/masuk'}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-[#0F172A]"
              >
                {dashboardHref ? 'Dashboard Saya' : 'Masuk'}
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        <section
          id="beranda"
          className="bg-hero relative overflow-x-clip pt-8 pb-24 sm:pt-12 sm:pb-32 lg:pt-14 lg:pb-40 scroll-mt-20"
        >
          <HeroThreeScene scrollProgress={heroScroll} />
          <div className="relative z-10 mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div
              className="relative z-0 mb-12 sm:mb-14 text-center will-change-transform"
              style={{
                transform: `translate3d(0, ${heroScroll * 180}px, 0)`,
                opacity: Math.max(1 - heroScroll * 3.2, 0),
                pointerEvents: heroScroll > 0.25 ? 'none' : 'auto',
              }}
            >
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Untuk tim brand &amp; agensi
              </p>

              <h1 className="mb-5 text-4xl sm:text-5xl lg:text-[56px] font-semibold text-white leading-[1.1] tracking-[-0.025em]">
                Deal kreator lebih cepat,
                <br />
                anggaran tetap aman
              </h1>

              <p className="mb-9 text-base sm:text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
                Tidak perlu lagi balas chat rate card satu per satu. Biarkan
                Limetra menegosiasikan penawaran sesuai batas yang Anda tentukan.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-6">
                <a
                  href="/daftar"
                  className="inline-flex items-center justify-center rounded-xl bg-white px-7 py-3 text-sm sm:text-[15px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090514]"
                >
                  Coba Demo
                </a>
                <a
                  href="#cara-kerja"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick('#cara-kerja');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-medium text-slate-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-4 focus-visible:ring-offset-[#090514] rounded-md"
                >
                  Lihat cara kerja <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>

            <div
              className="relative z-10 mx-auto max-w-4xl will-change-transform"
              style={{
                transform: `translate3d(0, ${heroScroll * -56}px, 0) scale(${1 - heroScroll * 0.03})`,
              }}
            >
              <div
                role="region"
                aria-label="Placeholder video demo Limetra"
                className="group relative aspect-video w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-[#0F0A1F]/90 shadow-2xl"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_40%,rgba(124,58,237,0.22),transparent_70%),radial-gradient(ellipse_45%_40%_at_80%_75%,rgba(20,184,166,0.14),transparent_70%)]"
                />

                <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
                  <div className="inline-flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-transform duration-200 group-hover:scale-105">
                    <Play className="h-7 w-7 sm:h-8 sm:w-8 translate-x-0.5 fill-white" />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-base sm:text-lg font-semibold text-white">
                      Demo Alur Negosiasi Limetra
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300">
                      01:30 · Segera hadir
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="fitur"
          className="bg-sec2 relative z-20 -mt-8 sm:-mt-12 rounded-t-[2rem] sm:rounded-t-[2.5rem] shadow-[0_-12px_36px_rgba(15,23,42,0.08)] py-20 sm:py-28 lg:py-32 scroll-mt-20"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-14 text-center">
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                Keunggulan Utama
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.02em] leading-[1.15] text-[#0F172A]">
                Apa yang dijaga Limetra
                <br />
                di setiap negosiasi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  img: '/images/pilar-1-isolasi.png',
                  imgScale: 'scale-[0.94]',
                  color: '#6D28D9',
                  label: 'Privasi Budget',
                  title: 'Batas Harga Rahasia',
                  desc: 'Anggaran maksimal tim tidak pernah bocor ke kreator, sehingga negosiasi tetap aman.',
                },
                {
                  img: '/images/pilar-2-cpe.png',
                  imgScale: 'scale-[0.84]',
                  color: '#0F766E',
                  label: 'Kalkulasi Akurat',
                  title: 'Hitungan Otomatis',
                  desc: 'Setiap angka penawaran dihitung sistem di luar AI agar biaya tetap masuk target.',
                },
                {
                  img: '/images/pilar-3-valueswap.png',
                  imgScale: 'scale-[1.16]',
                  color: '#4338CA',
                  label: 'Tukar Nilai',
                  title: 'Fleksibel Tanpa Tambah Kas',
                  desc: 'Jika harga terlalu tinggi, AI menawarkan tambahan konten atau hak tayang tanpa menaikkan budget.',
                },
                {
                  img: '/images/pilar-4-hitl.png',
                  imgScale: 'scale-100',
                  color: '#7E22CE',
                  label: 'Kendali Tim',
                  title: 'Persetujuan Akhir Manusia',
                  desc: 'Kesepakatan tidak pernah terkirim otomatis. Deal hanya sah setelah disetujui tim Anda.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="gsap-fitur-card rounded-2xl border border-slate-200 overflow-hidden bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="aspect-square overflow-hidden bg-white p-6 flex items-center justify-center border-b border-slate-100">
                    <Image
                      src={item.img}
                      alt={item.title}
                      width={1024}
                      height={1024}
                      sizes="(max-width: 768px) 80vw, (max-width: 1024px) 40vw, 260px"
                      className={`w-full h-full object-contain ${item.imgScale}`}
                    />
                  </div>
                  <div className="p-6">
                    <p
                      className="mb-2 text-xs font-semibold tracking-wide"
                      style={{ color: item.color }}
                    >
                      {item.label}
                    </p>
                    <h3 className="text-base font-semibold text-[#0F172A] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="keamanan"
          className="bg-white py-20 sm:py-28 lg:py-32 scroll-mt-20 border-t border-slate-100"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <div className="lg:col-span-5 lg:sticky lg:top-28">
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                  Perlindungan &amp; Kontrol
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.15] text-[#0F172A]">
                  AI membantu bernegosiasi, keputusan tetap terkendali
                </h2>
                <p className="mt-5 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Setiap pesan diperiksa, setiap angka divalidasi ulang oleh
                  sistem, dan keputusan akhir selalu kembali ke tangan tim Anda.
                </p>
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200">
                {[
                  {
                    num: '01',
                    label: 'Filter Pesan',
                    title: 'Cegah pesan manipulatif',
                    problem:
                      'Pihak luar bisa mencoba memancing AI membocorkan batas anggaran internal tim.',
                    guardrail:
                      'Pesan mencurigakan disaring otomatis sebelum dibaca AI dan langsung dicatat di riwayat audit.',
                  },
                  {
                    num: '02',
                    label: 'Cek Anggaran',
                    title: 'Validasi harga sebelum kirim',
                    problem:
                      'AI bisa salah hitung dan menyetujui harga yang melewati batas dana campaign.',
                    guardrail:
                      'Sistem memvalidasi ulang angka dan target biaya secara matematis sebelum balasan terkirim.',
                  },
                  {
                    num: '03',
                    label: 'Ambil Alih Tim',
                    title: 'Serah terima saat negosiasi buntu',
                    problem:
                      'Jika harga kreator terlalu jauh dari target, memaksa kompromi justru merugikan brand.',
                    guardrail:
                      'AI berhenti otomatis dan menyiapkan ringkasan singkat agar manajer tim bisa langsung mengambil alih.',
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="gsap-keamanan-row py-8 sm:py-9 flex flex-col sm:flex-row gap-4 sm:gap-8"
                  >
                    <div className="sm:w-32 shrink-0">
                      <span className="text-xs font-semibold text-slate-400 tracking-wide">
                        {item.num} · {item.label}
                      </span>
                    </div>
                    <div className="flex-1 space-y-3">
                      <h3 className="text-lg font-semibold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-500 leading-relaxed">
                        <span className="font-semibold text-rose-600">Risiko: </span>
                        {item.problem}
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        <span className="font-semibold text-teal-700">Solusi: </span>
                        {item.guardrail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="peran"
          className="bg-sec4 py-20 sm:py-28 lg:py-32 scroll-mt-20 border-t border-slate-100"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-14 text-center">
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                Akses Sesuai Peran
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.02em] leading-[1.15] text-[#0F172A]">
                Satu platform untuk brand,
                <br />
                kreator, dan admin
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[
                {
                  img: '/images/role-1-brand.png',
                  color: '#6D28D9',
                  label: 'Brand',
                  title: 'Dashboard Tim Brand',
                  desc: 'Atur batas anggaran, pantau status negosiasi, dan setujui deal akhir dalam satu tempat.',
                },
                {
                  img: '/images/role-2-kreator.png',
                  color: '#0F766E',
                  label: 'Kreator',
                  title: 'Link Negosiasi Tanpa Login',
                  desc: 'Kreator cukup membuka tautan khusus untuk membalas penawaran tanpa melihat budget internal.',
                },
                {
                  img: '/images/role-3-admin.png',
                  color: '#7E22CE',
                  label: 'Super Admin',
                  title: 'Kontrol & Audit Sistem',
                  desc: 'Hentikan aktivitas AI kapan saja dan tinjau seluruh catatan keamanan secara terpisah.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="gsap-peran-card rounded-2xl border border-slate-200 overflow-hidden bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-white p-6 flex items-center justify-center border-b border-slate-100">
                    <Image
                      src={item.img}
                      alt={item.title}
                      width={1024}
                      height={1024}
                      sizes="(max-width: 768px) 80vw, 340px"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-6">
                    <p
                      className="mb-2 text-xs font-semibold tracking-wide"
                      style={{ color: item.color }}
                    >
                      {item.label}
                    </p>
                    <h3 className="text-base font-semibold text-[#0F172A] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <VerticalStepperTimeline />
      </main>

      <footer className="relative overflow-hidden bg-[#090D1F] border-t border-white/10">
        {/* Subtle grid texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:96px_96px]"
        />

        <div className="relative z-10 mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-10">
            <div className="flex items-start gap-6 sm:gap-10 max-w-xl">
              <div
                aria-hidden="true"
                className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-gradient-to-br from-[#8B5CF6] via-[#67E8F9] to-[#2DD4BF] p-1.5"
              >
                <Image
                  src="/images/limetra-l-white.png"
                  alt=""
                  width={512}
                  height={512}
                  sizes="36px"
                  className="h-full w-full object-contain translate-x-[1px] -translate-y-[0.5px]"
                />
              </div>
              <div className="space-y-4">
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                  Di Limetra, kami membantu tim brand menegosiasikan rate card
                  kreator secara otomatis tanpa melewati batas anggaran. Keputusan
                  akhir selalu berada di tangan manusia.
                </p>
                <p className="text-xs text-slate-400">
                  © 2026 Limetra | Tim Izin Kompe, Universitas Brawijaya | Tech League 2026
                </p>
              </div>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="flex flex-wrap sm:flex-col sm:items-end gap-x-5 gap-y-2.5 text-sm font-medium text-slate-400"
            >
              <a
                href="#fitur"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#fitur');
                }}
                className="hover:text-white transition-colors"
              >
                Fitur
              </a>
              <a
                href="#keamanan"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#keamanan');
                }}
                className="hover:text-white transition-colors"
              >
                Keamanan
              </a>
              <a
                href="#peran"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#peran');
                }}
                className="hover:text-white transition-colors"
              >
                Peran
              </a>
              <a
                href="#cara-kerja"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#cara-kerja');
                }}
                className="hover:text-white transition-colors"
              >
                Cara Kerja
              </a>
              <a
                href="/tentang-kami"
                className="hover:text-white transition-colors"
              >
                Tentang Kami
              </a>
              <a
                href="/dokumentasi"
                className="hover:text-white transition-colors"
              >
                Dokumentasi
              </a>
            </nav>
          </div>
        </div>

        {/* Oversized cropped gradient wordmark */}
        <div
          aria-hidden="true"
          className="relative z-10 select-none overflow-hidden pt-4 sm:pt-6 -mb-[0.18em] text-center"
        >
          <span className="inline-block w-full bg-gradient-to-r from-[#8B5CF6]/85 via-[#2DD4BF]/85 to-[#8B5CF6]/85 bg-clip-text text-[22vw] lg:text-[21vw] font-bold leading-[0.82] tracking-[-0.04em] text-transparent">
            Limetra
          </span>
        </div>
      </footer>
    </div>
  );
}
