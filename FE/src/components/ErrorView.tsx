import Link from "next/link";
import HeroThreeScene from "@/components/hero/HeroThreeScene";

export interface ErrorViewProps {
  code: string;
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  homeLabel?: string;
  withThreeBackdrop?: boolean;
}

export function ErrorView({
  code,
  title,
  description,
  onRetry,
  retryLabel = "Coba Lagi",
  homeLabel = "Kembali ke Beranda",
  withThreeBackdrop = true,
}: ErrorViewProps) {
  const digits = code.slice(0, 3).padEnd(3, "0").split("");

  return (
    <main
      style={{ backgroundColor: "#090514", color: "#FFFFFF" }}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090514] px-6 py-20 text-center text-white"
    >
      {withThreeBackdrop ? <HeroThreeScene scrollProgress={0} /> : null}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_20%,rgba(124,58,237,0.16),transparent_70%),radial-gradient(ellipse_45%_40%_at_80%_85%,rgba(45,212,191,0.09),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center">
        <div
          aria-label={code}
          className="flex items-center justify-center gap-3 sm:gap-5"
        >
          {digits.map((digit, i) => (
            <span
              key={i}
              style={{ backgroundColor: "#FFFFFF", color: "#090514" }}
              className="flex h-24 w-24 sm:h-36 sm:w-36 items-center justify-center rounded-[1.75rem] sm:rounded-[2.5rem] bg-white text-5xl sm:text-7xl font-extrabold tracking-tight text-[#090514] select-none"
            >
              {digit}
            </span>
          ))}
        </div>

        <h1 className="mt-8 sm:mt-10 text-3xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] text-white leading-tight sm:whitespace-nowrap">
          {title}
        </h1>

        <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
          {description}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {onRetry ? (
            <>
              <button
                type="button"
                onClick={onRetry}
                style={{ backgroundColor: "#FFFFFF", color: "#090514" }}
                className="inline-flex min-h-[44px] min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-white px-8 py-3.5 text-sm sm:text-[15px] font-bold text-[#090514] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090514]"
              >
                {retryLabel}
              </button>
              <Link
                href="/"
                style={{ color: "#E2E8F0", borderColor: "rgba(255,255,255,0.2)" }}
                className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-xl border border-white/20 px-8 py-3.5 text-sm sm:text-[15px] font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090514]"
              >
                {homeLabel}
              </Link>
            </>
          ) : (
            <Link
              href="/"
              style={{ backgroundColor: "#FFFFFF", color: "#090514" }}
              className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-xl bg-white px-8 py-3.5 text-sm sm:text-[15px] font-bold text-[#090514] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090514]"
            >
              {homeLabel}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
