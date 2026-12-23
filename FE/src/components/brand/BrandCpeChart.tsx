"use client";

import { useState } from "react";
import { BRAND_CPE_TREND } from "@/lib/mock/brand.mock";
import { formatIdr } from "@/lib/mock/types";

export function BrandCpeChart() {
  // Default aktif di Min 5 (Rp 486, berada di bawah garis putus-putus target Rp 500)
  const [activeIndex, setActiveIndex] = useState(4);

  const width = 640;
  const height = 228;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 34;
  const padBottom = 34;

  const yMin = 400;
  const yMax = 550;
  const yTicks = [550, 500, 450, 400];

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  function xAt(index: number) {
    return padLeft + (index / (BRAND_CPE_TREND.length - 1)) * innerW;
  }

  function yAt(value: number) {
    const ratio = (value - yMin) / (yMax - yMin);
    return padTop + (1 - ratio) * innerH;
  }

  const points = BRAND_CPE_TREND.map((item, idx) => ({
    ...item,
    x: xAt(idx),
    y: yAt(item.projectedCpe),
  }));

  const pathD = points
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`;
      const prev = points[idx - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(" ");

  const targetY = yAt(500);
  const activePoint = points[activeIndex];
  const tooltipW = 128;
  const tooltipH = 38;
  const tooltipX = Math.min(
    Math.max(activePoint.x - tooltipW / 2, padLeft),
    width - padRight - tooltipW
  );
  const tooltipY = Math.max(activePoint.y - tooltipH - 12, 4);

  return (
    <div className="h-full rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Tren Proyeksi CPE vs Target Plafon
          </h2>
          <p className="text-[12px] text-[#526075] mt-0.5">
            Rata-rata biaya per engagement mingguan terjaga di bawah batas Rp 500
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5 text-[#5B21B6]">
            <span className="w-2.5 h-0.5 bg-[#6D28D9] rounded-full" />
            Proyeksi CPE
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#526075]">
            <span className="w-2.5 h-0.5 border-t border-dashed border-[#94A3B8]" />
            Batas Target Rp 500
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[460px]"
          role="img"
          aria-label="Grafik tren proyeksi CPE mingguan dari Min 1 hingga Min 7 terhadap batas target Rp 500"
        >
          <defs>
            <linearGradient id="brand-cpe-band" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#6D28D9" stopOpacity="0" />
            </linearGradient>
            <filter id="brand-tooltip-shadow" x="-15%" y="-15%" width="130%" height="145%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0E0B18" floodOpacity="0.18" />
            </filter>
          </defs>

          {yTicks.map((tick) => {
            const y = yAt(tick);
            const isTarget = tick === 500;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={isTarget ? "#94A3B8" : "#F1F5F9"}
                  strokeWidth={isTarget ? 1.25 : 1}
                  strokeDasharray={isTarget ? "4 4" : undefined}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#64748B] text-[10.5px] font-medium tabular-nums"
                >
                  {formatIdr(tick)}
                </text>
              </g>
            );
          })}

          {/* Highlight band vertikal lembut bergradasi mengikuti titik aktif */}
          <rect
            x={activePoint.x - 20}
            y={padTop}
            width={40}
            height={innerH}
            rx={6}
            fill="url(#brand-cpe-band)"
          />

          <line
            x1={activePoint.x}
            y1={activePoint.y}
            x2={activePoint.x}
            y2={padTop + innerH}
            stroke="#6D28D9"
            strokeOpacity={0.22}
            strokeWidth={1}
            strokeDasharray="3 3"
          />

          <path
            d={pathD}
            fill="none"
            stroke="#6D28D9"
            strokeWidth={2.25}
            strokeLinecap="round"
          />

          <line
            x1={padLeft}
            y1={targetY}
            x2={width - padRight}
            y2={targetY}
            stroke="#94A3B8"
            strokeWidth={1.25}
            strokeDasharray="4 4"
            pointerEvents="none"
          />

          {points.map((pt, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <g
                key={pt.week}
                tabIndex={0}
                role="button"
                aria-label={`${pt.week}, proyeksi CPE ${formatIdr(pt.projectedCpe)} per engagement`}
                aria-pressed={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={pt.x - 24}
                  y={padTop}
                  width={48}
                  height={innerH + 24}
                  fill="transparent"
                />
                {isSelected ? (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={8}
                    fill="#6D28D9"
                    fillOpacity={0.14}
                  />
                ) : null}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 4.5 : 3}
                  fill={isSelected ? "#6D28D9" : "#FFFFFF"}
                  stroke="#6D28D9"
                  strokeWidth={2}
                />
                <text
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10.5px] tabular-nums ${
                    isSelected
                      ? "fill-[#5B21B6] font-semibold"
                      : "fill-[#64748B] font-medium"
                  }`}
                >
                  {pt.week}
                </text>
              </g>
            );
          })}

          <g
            transform={`translate(${tooltipX}, ${tooltipY})`}
            pointerEvents="none"
            filter="url(#brand-tooltip-shadow)"
          >
            <rect width={tooltipW} height={tooltipH} rx={8} fill="#0E0B18" />
            <text
              x={tooltipW / 2}
              y={14}
              textAnchor="middle"
              className="fill-[#CBD5E1] text-[9.5px] font-medium"
            >
              {activePoint.week}
            </text>
            <text
              x={tooltipW / 2}
              y={29}
              textAnchor="middle"
              className="fill-white text-[11px] font-semibold tabular-nums"
            >
              {formatIdr(activePoint.projectedCpe)} / eng.
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
