'use client';

import { useState, useEffect, useRef } from 'react';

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

export default function VerticalStepperTimeline() {
  const [activeStep, setActiveStep] = useState<number>(1);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const stepId = Number(entry.target.getAttribute('data-step-id'));
            if (stepId && !isNaN(stepId)) {
              setActiveStep(stepId);
            }
          }
        });
      },
      { threshold: 0.4, rootMargin: '-80px 0px -120px 0px' }
    );

    stepRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mt-12">
          <div className="lg:col-span-4">
            <div className="space-y-6">
              {STEPS.map((step) => (
                <div
                  key={step.id}
                  ref={(el) => {
                    stepRefs.current[step.id - 1] = el;
                  }}
                  data-step-id={step.id}
                  onClick={() => setActiveStep(step.id)}
                  className={`cursor-pointer p-4 rounded-2xl border transition-all duration-300 ${
                    activeStep === step.id
                      ? 'bg-slate-50 border-slate-300'
                      : 'bg-white border-transparent hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                        activeStep === step.id
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {step.number}
                    </div>
                    <div className="flex-1">
                      <span className={`text-xs font-semibold tracking-wider ${
                        activeStep === step.id ? 'text-indigo-600' : 'text-slate-400'
                      }`}>
                        {step.tag}
                      </span>
                      <h3 className={`text-base font-semibold ${
                        activeStep === step.id ? 'text-slate-900' : 'text-slate-600'
                      }`}>
                        {step.title}
                      </h3>
                    </div>
                  </div>
                  {activeStep === step.id && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {step.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="sticky top-24">
              {STEPS.map((step) => (
                <div
                  key={step.id}
                  className={`transition-all duration-500 ${
                    activeStep === step.id
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 absolute pointer-events-none -translate-y-4'
                  }`}
                >
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                    <div className="flex items-start justify-between mb-5">
                      <div>
                        <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                          {step.tag}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                          {step.title}
                        </h3>
                      </div>
                      <span
                        className="px-3 py-1.5 rounded-lg text-xs font-medium"
                        style={{
                          backgroundColor: step.color.bg,
                          color: step.color.text,
                        }}
                      >
                        {step.chip}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed mb-6">
                      {step.description}
                    </p>
                    <div className="bg-white rounded-2xl p-6 border border-slate-100">
                      <div className="flex items-center justify-center h-52 sm:h-60">
                        <img
                          src={`/images/flow-${step.id}-${
                            step.id === 1 ? 'negotiating' : step.id === 2 ? 'approval' : step.id === 3 ? 'agreed' : 'audit-pdf'
                          }.png`}
                          alt={step.title}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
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
                <img
                  src={item.img}
                  alt={item.title}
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