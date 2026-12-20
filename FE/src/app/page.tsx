'use client';

import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import VerticalStepperTimeline from '@/components/timeline/VerticalStepperTimeline';

type NavKey = 'beranda' | 'mekanisme' | 'guardrail' | 'ekosistem' | 'alur';

const SECTION_LINKS: { key: NavKey; label: string; href: string }[] = [
  { key: 'beranda', label: 'Beranda', href: '#beranda' },
  { key: 'mekanisme', label: 'Mekanisme', href: '#mekanisme' },
  { key: 'guardrail', label: 'Guardrail AI', href: '#guardrail' },
  { key: 'ekosistem', label: 'Ekosistem', href: '#ekosistem' },
  { key: 'alur', label: 'Alur Kontrak', href: '#alur' },
];

export default function LandingPage() {
  const [activeKey, setActiveKey] = useState<NavKey>('beranda');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['beranda', 'mekanisme', 'guardrail', 'ekosistem', 'alur'] as NavKey[];
      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom > 100) {
            setActiveKey(section);
            break;
          }
        }
      }
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 },
    );

    document.querySelectorAll('.reveal-card').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (href: string) => {
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      setMobileOpen(false);
    }
  };

  return (
    <div className="min-h-full bg-[#090514] text-text-main font-sans">
      <header className="sticky top-0 z-40 border-b border-transparent bg-[#090514]/80 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-[1264px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('#beranda');
              setActiveKey('beranda');
            }}
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
          >
            <img
              src="/LogoLimetra.png"
              alt="Limetra"
              width={34}
              height={34}
              className="h-[34px] w-[34px] shrink-0 object-contain"
            />
            <span className="text-xl font-bold tracking-tight text-white">
              Limetra
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 md:flex"
          >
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
                  className={`relative py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                    isActive ? 'font-semibold text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-1 h-[2.5px] bg-gradient-to-r from-[#8B5CF6] to-[#2DD4BF]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <a
              href="#alur"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('#alur');
              }}
              className="text-[13px] font-medium text-slate-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
            >
              Masuk
            </a>
            <a
              href="#alur"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('#alur');
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] bg-white px-5 text-[13px] font-bold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              Buka Dashboard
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
                        className="h-1 w-6 bg-gradient-to-r from-[#8B5CF6] to-[#2DD4BF]"
                      />
                    )}
                  </a>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              <a
                href="#alur"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#alur');
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white"
              >
                Masuk
              </a>
              <a
                href="#alur"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick('#alur');
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-[#0F172A]"
              >
                Buka Dashboard
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        <section
          id="beranda"
          className="bg-hero relative overflow-hidden pt-8 pb-20 sm:pt-12 sm:pb-28 lg:pt-16 lg:pb-36"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-16 text-center">
              <div className="mb-6 inline-flex flex-col items-center gap-3">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-white">
                  GUARDRAIL DETERMINISTIK HITL
                </span>
                <span
                  aria-hidden="true"
                  className="h-[1.5px] w-72 max-w-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4]"
                />
              </div>

              <h1 className="mb-6 text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                Negosiasi Kreator Skala Besar,
                <br />
                Tetap di Kendali Manusia.
              </h1>

              <p className="mb-12 text-base sm:text-lg text-slate-200 max-w-3xl mx-auto leading-relaxed">
                Limetra mengunci batas anggaran di lapisan deterministik, memastikan
                setiap penawaran AI selalu berada di bawah plafon internal.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-24">
                <a
                  href="#alur"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick('#alur');
                  }}
                  className="inline-flex items-center justify-center rounded-2xl bg-white px-8 py-3.5 text-base font-bold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  Masuk Demo Brand
                </a>
                <a
                  href="#alur"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick('#alur');
                  }}
                  className="inline-flex items-center justify-center rounded-2xl border-2 border-[#7C3AED] px-8 py-3.5 text-base font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  Simulasi Portal Kreator
                </a>
              </div>
            </div>

            <div className="relative h-[380px] sm:h-[450px] lg:h-[420px] mb-8">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full max-w-2xl rounded-3xl border border-slate-200/50 bg-white/70 backdrop-blur-2xl px-6 sm:px-8 py-8 shadow-2xl">
                  <div className="mb-8 pb-6 border-b border-slate-200/60">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold tracking-[0.15em] text-[#6D28D9] mb-1">
                          @kreator / Kalibrasi CPE
                        </p>
                        <p className="text-xs text-[#475569]">
                          Penawaran tervalidasi di bawah batas plafon internal
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold tracking-[0.15em] text-[#6D28D9]">
                          CPE Terkendali
                        </p>
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-6 h-2.5 w-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#14B8A6]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="rounded-lg border border-slate-200/50 bg-white px-3 py-2.5">
                      <p className="text-[11px] font-semibold tracking-[0.15em] text-[#0F172A]">
                        Pre-LLM
                      </p>
                      <p className="text-[10px] text-[#475569]">Filter aktif</p>
                    </div>
                    <div className="rounded-lg border border-slate-200/50 bg-white px-3 py-2.5">
                      <p className="text-[11px] font-semibold tracking-[0.15em] text-[#0F172A]">
                        Batas CPE
                      </p>
                      <p className="text-[10px] text-[#475569]">Sesuai target</p>
                    </div>
                    <div className="rounded-lg border border-slate-200/50 bg-white px-3 py-2.5">
                      <p className="text-[11px] font-semibold tracking-[0.15em] text-[#0F172A]">
                        Trade-Off
                      </p>
                      <p className="text-[10px] text-[#475569]">Nilai non-tunai</p>
                    </div>
                    <div className="rounded-lg bg-[#0F172A] px-3 py-2.5">
                      <p className="text-[11px] font-semibold tracking-[0.15em] text-white">
                        HITL Gate
                      </p>
                      <p className="text-[10px] text-[#5EEAD4]">Otorisasi Brand</p>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-100/50 px-3 py-2 border border-slate-200/50">
                    <p className="text-xs text-[#475569]">
                      Konteks Sesi Negosiasi Campaign <span className="ml-2 font-semibold">Status: Menunggu HITL</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 pointer-events-none hidden lg:flex items-center justify-between px-0">
                <div className="w-44 space-y-12">
                  <div className="rounded-2xl border border-white/30 bg-white/90 backdrop-blur-md px-5 py-4 shadow-lg">
                    <p className="text-xs font-bold tracking-[0.15em] text-[#6D28D9]">
                      PRE-LLM GATE
                    </p>
                    <p className="mt-2 text-xs font-semibold text-slate-700">
                      Blokir prompt injection
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/30 bg-white/90 backdrop-blur-md px-5 py-4 shadow-lg">
                    <p className="text-xs font-bold tracking-[0.15em] text-[#06B6D4]">
                      DI LUAR LLM
                    </p>
                    <p className="mt-2 text-xs font-semibold text-slate-700">
                      Plafon rahasia terisolasi
                    </p>
                  </div>
                </div>

                <div className="w-44 flex flex-col space-y-12">
                  <div className="rounded-2xl border border-white/30 bg-white/90 backdrop-blur-md px-5 py-4 shadow-lg">
                    <p className="text-xs font-bold tracking-[0.15em] text-[#6D28D9]">
                      HITL MUTLAK
                    </p>
                    <p className="mt-2 text-xs font-semibold text-slate-700">
                      Persetujuan final Brand
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/30 bg-white/90 backdrop-blur-md px-5 py-4 shadow-lg">
                    <p className="text-xs font-bold tracking-[0.15em] text-[#06B6D4]">
                      7-STATE FSM
                    </p>
                    <p className="mt-2 text-xs font-semibold text-slate-700">
                      Siklus tervalidasi
                    </p>
                  </div>
                </div>
              </div>

              <svg className="absolute inset-0 pointer-events-none hidden lg:block" width="100%" height="100%">
                <defs>
                  <linearGradient id="connectorGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <line x1="11%" y1="50%" x2="50%" y2="50%" stroke="url(#connectorGrad)" strokeWidth="2" strokeLinecap="round" />
                <line x1="50%" y1="50%" x2="89%" y2="50%" stroke="url(#connectorGrad)" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </section>

        <section
          id="mekanisme"
          className="bg-sec2 py-20 sm:py-28 lg:py-36"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-16 text-center">
              <div className="mb-6 inline-flex flex-col items-center gap-3">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-[#0F172A]">
                  4 PILAR PROTEKSI FINANSIAL
                </span>
                <span
                  aria-hidden="true"
                  className="h-[1.5px] w-72 max-w-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4]"
                />
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0F172A]">
                Apa yang Dijaga Limetra
                <br />
                di Setiap Negosiasi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  img: '/images/pilar-1-isolasi.svg',
                  color: '#7C3AED',
                  label: 'ISOLASI PLAFON',
                  title: 'Isolasi Plafon Rahasia',
                  desc: 'Plafon internal terisolasi penuh dari LLM agar @kreator hanya menawar dalam batas publik.',
                },
                {
                  img: '/images/pilar-2-cpe.svg',
                  color: '#0D9488',
                  label: 'KALKULASI CPE',
                  title: 'Kalkulasi CPE Deterministik',
                  desc: 'Evaluasi matematis di luar LLM menjaga biaya per engagement selalu berada di bawah target CPE.',
                },
                {
                  img: '/images/pilar-3-valueswap.svg',
                  color: '#4F46E5',
                  label: 'TRADE-OFF NON-TUNAI',
                  title: 'Trade-Off Nilai Non-Tunai',
                  desc: 'Konsesi hak tayang atau deliverable non-tunai memperbesar nilai kampanye tanpa menaikkan biaya tunai.',
                },
                {
                  img: '/images/pilar-4-hitl.svg',
                  color: '#9333EA',
                  label: 'GERBANG HITL',
                  title: 'Gerbang Persetujuan HITL',
                  desc: 'Otorisasi final ke status sepakat hanya sah melalui persetujuan manual Campaign Manager.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="reveal-card rounded-3xl border-2 border-cyan-300/50 overflow-hidden bg-white
shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="aspect-[400/280] overflow-hidden bg-slate-50">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div
                      className="inline-block mb-3 text-xs font-bold tracking-[0.15em]"
                      style={{ color: item.color }}
                    >
                      {item.label}
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A] mb-3">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="guardrail"
          className="bg-white py-20 sm:py-28 lg:py-36"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-16 text-center">
              <div className="mb-6 inline-flex flex-col items-center gap-3">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-[#0F172A]">
                  GUARDRAIL &amp; AUDIT
                </span>
                <span
                  aria-hidden="true"
                  className="h-[1.5px] w-72 max-w-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4]"
                />
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0F172A]">
                Otonomi AI Tanpa Guardrail
                <br />
                Tidak Cukup untuk Finansial.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {[
                {
                  num: '01',
                  label: 'PRE-LLM FILTER',
                  title: 'Prompt Injection Diblokir Pra-LLM',
                  problem:
                    'Instruksi manipulatif mencoba memancing kebocoran batas anggaran internal.',
                  guardrail:
                    'Filter pra-LLM memblokir pesan sebelum menyentuh model dan mencatat insiden @kreator di audit logs.',
                },
                {
                  num: '02',
                  label: 'DETERMINISTIC CHECK',
                  title: 'Cek Plafon Deterministik',
                  problem:
                    'Model bahasa rawan halusinasi angka dan menyetujui tarif melampaui batas anggaran.',
                  guardrail:
                    'Mesin kalkulasi mengunci batas plafon dan target CPE secara deterministik di luar LLM sebelum kirim.',
                },
                {
                  num: '03',
                  label: 'ESCALATION HANDOFF',
                  title: 'Escalation Handoff Brief',
                  problem:
                    'Negosiasi buntu atau tarif jauh melampaui plafon berisiko memaksa kompromi merugikan.',
                  guardrail:
                    'AI berhenti otomatis (ESCALATED) dan menyusun brief ringkas siap ambil alih Campaign Manager.',
                },
              ].map((item, idx) => (
                <div key={idx} className="reveal-card rounded-3xl border-2 border-cyan-300/50 p-6 sm:p-8
bg-white">
                  <div className="mb-6">
                    <span className="text-xs font-bold text-cyan-600 tracking-[0.2em]">
                      {item.num} / {item.label}
                    </span>
                    <h3 className="text-lg font-bold text-[#0F172A] mt-3">
                      {item.title}
                    </h3>
                  </div>
                  <div className="space-y-5 text-xs sm:text-sm">
                    <div className="pb-5 border-b border-slate-200">
                      <p className="font-bold text-red-600 mb-2">MASALAH</p>
                      <p className="text-slate-600">{item.problem}</p>
                    </div>
                    <div>
                      <p className="font-bold text-cyan-600 mb-2">
                        → GUARDRAIL
                      </p>
                      <p className="text-slate-600">{item.guardrail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mb-12">
              <p className="text-xs sm:text-sm text-slate-600 tracking-wide mb-4">
                Pre-LLM → Cek Deterministik → HITL Gate
              </p>
              <p className="text-base sm:text-lg text-[#0F172A] leading-relaxed max-w-3xl mx-auto">
                Limetra memisahkan kecerdasan bahasa dari batas finansial
                deterministik, dengan manusia sebagai pemegang keputusan akhir.
              </p>
            </div>
          </div>
        </section>

        <section
          id="ekosistem"
          className="bg-sec4 py-20 sm:py-28 lg:py-36"
        >
          <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8">
            <div className="mb-16 text-center">
              <div className="mb-6 inline-flex flex-col items-center gap-3">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-[#0F172A]">
                  ARSITEKTUR PERAN &amp; ISOLASI
                </span>
                <span
                  aria-hidden="true"
                  className="h-[1.5px] w-72 max-w-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4]"
                />
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0F172A]">
                Tiga Peran Terpisah dalam
                <br />
                Satu Ekosistem Terkendali
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {[
                {
                  img: '/images/role-1-brand.svg',
                  color: '#7C3AED',
                  label: 'BRAND',
                  title: 'Portal Brand & Agent Brain',
                  desc: 'Atur plafon rahasia, pantau 7-state FSM, dan sahkan deal secara manual.',
                },
                {
                  img: '/images/role-2-kreator.svg',
                  color: '#06B6D4',
                  label: 'KREATOR',
                  title: 'Portal Kreator Tanpa Login',
                  desc: 'Akses magic link berbasis metrik publik tanpa ekspos plafon internal.',
                },
                {
                  img: '/images/role-3-admin.svg',
                  color: '#8B5CF6',
                  label: 'SUPER ADMIN',
                  title: 'Global AI Kill-Switch & Audit',
                  desc: 'Hentikan LLM seketika dan pantau log pelanggaran secara terpisah.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="reveal-card rounded-3xl border-2 border-cyan-300/50 overflow-hidden bg-white/90
backdrop-blur-lg"
                >
                  <div className="aspect-[480/270] overflow-hidden bg-slate-50">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div
                      className="inline-block mb-3 text-xs font-bold tracking-[0.15em]"
                      style={{ color: item.color }}
                    >
                      {item.label}
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {[
                {
                  img: '/images/util-contract-pdf.svg',
                  title: 'Kontrak Final & Audit PDF',
                  desc: 'Unduh ringkasan deal dan bukti lolos guardrail.',
                },
                {
                  img: '/images/util-sandbox-reset.svg',
                  title: 'Master KOL & Reset Sandbox',
                  desc: 'Reset data simulasi lokal ke kondisi awal kapan saja.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="reveal-card rounded-3xl border-2 border-cyan-300/50 p-6 flex gap-6 items-center h-full bg-white/90 backdrop-blur-lg"
                >
                  <div className="w-20 h-20 shrink-0 flex items-center justify-center rounded-2xl bg-slate-50 overflow-hidden">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-1">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <VerticalStepperTimeline />
      </main>

      <div className="bg-gradient-to-b from-white via-indigo-50 to-[#1E1035]">
        <div className="max-w-[1264px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="#beranda"
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-semibold hover:opacity-90 transition-opacity"
            >
              Buka Dashboard Demo
            </a>
            <a
              href="#beranda"
              className="px-8 py-3 rounded-xl border border-slate-400 text-slate-700 font-semibold hover:bg-white/50 transition-colors"
            >
              Simulasi Portal Kreator
            </a>
          </div>
        </div>
      </div>

      <footer className="bg-[#090D1F]">
        <div className="mx-auto max-w-[1264px] px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="border-t border-white/10 pt-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-center sm:text-left">
              <p className="text-xs sm:text-sm text-slate-400">
                © 2026 Limetra | Tim Izin Kompe, Universitas Brawijaya | Tech League 2026
              </p>
              <div className="flex flex-wrap justify-center sm:justify-end gap-x-3 text-xs sm:text-sm text-slate-400">
                <span>Dashboard</span>
                <span>|</span>
                <span>Portal Kreator</span>
                <span>|</span>
                <span>Konsol AI Ops</span>
                <span>|</span>
                <span>Masuk</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
