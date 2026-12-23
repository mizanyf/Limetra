"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BRAND_CPE_TREND } from "@/lib/mock/brand.mock";
import { formatIdr } from "@/lib/mock/types";

interface TooltipPayloadItem {
  value?: number;
  payload?: {
    week: string;
    projectedCpe: number;
    targetCpe: number;
  };
}

function CustomCpeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-lg bg-[#0E0B18] px-3 py-2 text-center shadow-[0_8px_24px_rgba(14,11,24,0.28)]">
      <p className="text-[11px] font-medium text-[#CBD5E1]">{item.week}</p>
      <p className="text-[12.5px] font-semibold text-white tabular-nums mt-0.5">
        {formatIdr(item.projectedCpe)} / eng.
      </p>
    </div>
  );
}

export function BrandCpeChart() {
  return (
    <div className="h-full rounded-[14px] bg-white border border-[#EAECEF] p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Tren Biaya per Interaksi (CPE)
          </h2>
          <p className="text-[12px] text-[#526075] mt-0.5">
            Rata-rata CPE mingguan terjaga di bawah target Rp 500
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

      <div className="w-full h-[230px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={BRAND_CPE_TREND}
            margin={{ top: 16, right: 16, left: 0, bottom: 4 }}
          >
            <defs>
              <linearGradient id="brandCpeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6D28D9" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#6D28D9" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="#F1F5F9"
              strokeWidth={1}
            />

            <XAxis
              dataKey="week"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11, fontWeight: 500 }}
              dy={8}
            />

            <YAxis
              domain={[400, 550]}
              ticks={[400, 450, 500, 550]}
              axisLine={false}
              tickLine={false}
              width={56}
              tick={{ fill: "#64748B", fontSize: 11, fontWeight: 500 }}
              tickFormatter={(value: number) => formatIdr(value)}
            />

            <Tooltip
              content={<CustomCpeTooltip />}
              cursor={{
                stroke: "#6D28D9",
                strokeOpacity: 0.25,
                strokeWidth: 1,
                strokeDasharray: "3 3",
              }}
            />

            <ReferenceLine
              y={500}
              stroke="#94A3B8"
              strokeWidth={1.25}
              strokeDasharray="4 4"
            />

            <Area
              type="monotone"
              dataKey="projectedCpe"
              stroke="#6D28D9"
              strokeWidth={2.25}
              fill="url(#brandCpeFill)"
              dot={{
                r: 3.5,
                fill: "#FFFFFF",
                stroke: "#6D28D9",
                strokeWidth: 2,
              }}
              activeDot={{
                r: 5.5,
                fill: "#6D28D9",
                stroke: "#EDE9FE",
                strokeWidth: 4,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
