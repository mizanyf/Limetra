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
    tag: 'NEGOTIATING',
    title: 'AI Bernegosiasi di Batas CPE',
    description: 'Negosiasi otomatis berjalan presisi di dalam koridor anggaran dan target CPE.',
    chip: 'AI Active — Negosiasi Batas CPE',
    color: {
      text: '#4338CA',
      bg: '#E0E7FF',
      border: '#818CF8',
    },
  },
  {
    id: 2,
    number: '02',
    tag: 'PENDING_APPROVAL',
    title: 'Menunggu Otorisasi HITL',
    description: 'Hasil negosiasi masuk antrean tinjauan untuk persetujuan manual Brand.',
    chip: 'Pending — Menunggu Otorisasi Brand',
    color: {
      text: '#B45309',
      bg: '#FEF3C7',
      border: '#FBBF24',
    },
  },
  {
    id: 3,
    number: '03',
    tag: 'AGREED',
    title: 'Disahkan Manual Campaign Manager',
    description: 'Kesepakatan resmi dikunci setelah diverifikasi langsung oleh manusia.',
    chip: 'Handoff — Otorisasi Manual',
    color: {
      text: '#047857',
      bg: '#D1FAE5',
      border: '#34D399',
    },
  },
  {
    id: 4,
    number: '04',
    tag: 'AUDIT SUMMARY PDF',
    title: 'Kontrak Final & Bukti Guardrail',
    description: 'Kontrak final terbit otomatis bersama sertifikat audit guardrail lengkap.',
    chip: 'Final — PDF Audit Terbit',
    color: {
      text: '#7C3AED',
      bg: '#EDE9FE',
      border: '#A78BFA',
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
    <section className="bg-white relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 lg:py-28">
        <div className="text-center mb-14">
          <div className="inline-flex flex-col items-center gap-3 mb-6">
            <span className="text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">
              ALUR KONTRAK &amp; AUDIT DETERMINISTIK
            </span>
            <span className="h-[1.5px] w-24 bg-gradient-to-r from-[#818CF8] to-[#06B6D4]" />
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900">
            Alur Negosiasi, Otorisasi,
            <br />
            hingga Kontrak Final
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
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                      <div className="flex items-center justify-center h-40">
                        <img
                          src={`/images/flow-${step.id}-${
                            step.id === 1 ? 'negotiating' : step.id === 2 ? 'approval' : step.id === 3 ? 'agreed' : 'audit-pdf'
                          }.svg`}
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
      </div>
    </section>
  );
}