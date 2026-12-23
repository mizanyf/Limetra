export type KpiTone = "violet" | "amber" | "emerald" | "slate" | "rose";

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: KpiTone;
}

const TONE_BG: Record<KpiTone, string> = {
  violet: "bg-[#F5F3FF]",
  amber: "bg-[#FEF9EC]",
  emerald: "bg-[#ECFDF5]",
  slate: "bg-[#F1F5F9]",
  rose: "bg-[#FFF1F2]",
};

const TONE_SUBLABEL: Record<KpiTone, string> = {
  violet: "text-[#5B21B6]",
  amber: "text-[#B45309]",
  emerald: "text-[#047857]",
  slate: "text-[#475569]",
  rose: "text-[#BE123C]",
};

export function KpiCard({
  label,
  value,
  sublabel,
  tone = "slate",
}: KpiCardProps) {
  return (
    <div
      className={`rounded-[14px] border border-black/[0.04] hover:border-black/[0.08] transition-colors px-5 py-4 flex flex-col justify-between min-h-[108px] ${TONE_BG[tone]}`}
    >
      <span className="text-[12px] font-medium text-slate-600">{label}</span>
      <span className="text-[26px] font-semibold tracking-tight text-[#111827] tabular-nums leading-tight mt-1">
        {value}
      </span>
      {sublabel ? (
        <span className={`text-[12px] font-medium mt-1 ${TONE_SUBLABEL[tone]}`}>
          {sublabel}
        </span>
      ) : null}
    </div>
  );
}
