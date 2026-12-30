'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';

interface Step {
  id: number;
  number: string;
  tag: string;
  title: string;
  description: string;
  chip: string;
  color: {
    text: string;
    bg: string;
    border: string;
  };
}

const STEPS: Step[] = [
  {
    id: 1,
    number: '01',
    tag: 'Negosiasi',
    title: 'AI menawar sesuai batas budget',
    description: 'Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur.',
    chip: 'AI Aktif',
    color: {
      text: '#4338CA',
      bg: '#EEF2FF',
      border: '#C7D2FE',
    },
  },
  {
    id: 2,
    number: '02',
    tag: 'Menunggu Persetujuan',
    title: 'Masuk antrean tinjauan tim',
    description: 'Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand.',
    chip: 'Menunggu Tinjauan',
    color: {
      text: '#B45309',
      bg: '#FFFBEB',
      border: '#FDE68A',
    },
  },
  {
    id: 3,
    number: '03',
    tag: 'Disetujui',
    title: 'Disahkan secara manual oleh tim',
    description: 'Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju.',
    chip: 'Persetujuan Manual',
    color: {
      text: '#047857',
      bg: '#ECFDF5',
      border: '#A7F3D0',
    },
  },
  {
    id: 4,
    number: '04',
    tag: 'Kontrak & Ringkasan',
    title: 'Dokumen final siap diunduh',
    description: 'Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran.',
    chip: 'PDF Terbit',
    color: {
      text: '#6D28D9',
      bg: '#F5F3FF',
      border: '#DDD6FE',
    },
  },
];

const AUTO_ADVANCE_MS = 4000;

export default function VerticalStepperTimeline() {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (isPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setTimeout(() => {
      setActiveStep((prev) => (prev % STEPS.length) + 1);
    }, AUTO_ADVANCE_MS);

    return () => window.clearTimeout(timer);
  }, [activeStep, isPaused]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const isActive = idx + 1 === activeStep;
      if (prefersReducedMotion) {
        gsap.set(el, { opacity: isActive ? 1 : 0, y: 0, scale: 1 });
        return;
      }
      gsap.to(el, {
        opacity: isActive ? 1 : 0,
        y: isActive ? 0 : 10,
        scale: isActive ? 1 : 0.985,
        duration: isActive ? 0.36 : 0.22,
        ease: isActive ? 'power3.out' : 'power2.out',
        overwrite: 'auto',
      });
    });
  }, [activeStep]);

  return (
    <section id="cara-kerja" className="bg-white relative scroll-mt-20 border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 lg:py-28">
        <div className="text-center mb-14">
          <p className="mb-3 text-xs font-medium tracking-[0.14em] text-slate-500 uppercase">
            Alur Kerja
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.02em] leading-[1.15] text-slate-900">
            Dari negosiasi awal hingga
            <br />
            kontrak siap tanda tangan
          </h2>
        </div>

        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mt-12"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="lg:col-span-4">
            <div className="space-y-4">
              {STEPS.map((step) => {
                const isActive = activeStep === step.id;
                return (
                  <button
                    type="button"
                    key={step.id}
                    data-step-id={step.id}
                    aria-pressed={isActive}
                    onClick={() => setActiveStep(step.id)}
                    className={`w-full text-left cursor-pointer p-4 rounded-2xl border transition-colors duration-300 ${
                      isActive
                        ? 'bg-slate-50 border-slate-300'
                        : 'bg-white border-transparent hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-sm font-bold transition-colors duration-300 ${
                          isActive
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {step.number}
                      </div>
                      <div className="flex-1">
                        <span className={`text-xs font-semibold tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-indigo-600' : 'text-slate-400'
                        }`}>
                          {step.tag}
                        </span>
                        <h3 className={`text-base font-semibold transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-slate-600'
                        }`}>
                          {step.title}
                        </h3>
                      </div>
                    </div>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0 mt-0'
                      }`}
                    >
                      <p className="overflow-hidden text-sm text-slate-600 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="sticky top-24 grid">
              {STEPS.map((step, idx) => {
                const isActive = activeStep === step.id;
                return (
                  <div
                    key={step.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    aria-hidden={!isActive}
                    className={`col-start-1 row-start-1 will-change-[opacity,transform] ${
                      isActive ? 'z-10 pointer-events-auto opacity-100' : 'z-0 pointer-events-none opacity-0'
                    }`}
                  >
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm h-full flex flex-col">
                      <div className="flex items-start justify-between gap-4 mb-5">
                        <div>
                          <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                            {step.tag}
                          </span>
                          <h3 className="text-xl sm:text-2xl font-semibold text-slate-900 mt-1">
                            {step.title}
                          </h3>
                        </div>
                        <span
                          className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium"
                          style={{
                            backgroundColor: step.color.bg,
                            color: step.color.text,
                          }}
                        >
                          {step.chip}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed mb-6 min-h-[3rem]">
                        {step.description}
                      </p>
                      <div className="bg-white rounded-2xl p-6 border border-slate-100 mt-auto">
                        <div className="flex items-center justify-center h-52 sm:h-60">
                          <Image
                            src={`/images/flow-${step.id}-${
                              step.id === 1 ? 'negotiating' : step.id === 2 ? 'approval' : step.id === 3 ? 'agreed' : 'audit-pdf'
                            }.png`}
                            alt={step.title}
                            width={1024}
                            height={1024}
                            sizes="(max-width: 768px) 80vw, 320px"
                            className="max-h-full max-w-full w-auto h-auto object-contain"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-slate-200 bg-white grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 overflow-hidden">
          {[
            {
              img: '/images/util-contract-pdf.png',
              title: 'Kontrak & Ringkasan PDF',
              desc: 'Unduh hasil kesepakatan lengkap beserta bukti pengecekan anggaran.',
            },
            {
              img: '/images/util-sandbox-reset.png',
              title: 'Data Simulasi Siap Reset',
              desc: 'Uji coba skenario negosiasi dan kembalikan data demo ke awal kapan saja.',
            },
          ].map((item, idx) => (
            <div key={idx} className="p-6 flex items-center gap-5">
              <div className="w-14 h-14 shrink-0 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden p-1.5">
                <Image
                  src={item.img}
                  alt={item.title}
                  width={1024}
                  height={1024}
                  sizes="56px"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}