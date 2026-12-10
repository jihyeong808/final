"use client";

import { Cell, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CreditStat, MethodStat } from "@/lib/dashboard";

interface DistributionChartsProps {
  methodData: MethodStat[];
  creditData: CreditStat[];
  totalCourses: number;
}

const PALETTE = [
  "#1E3A8A", // brand-navy
  "#0ea5e9", // sky-500
  "#6366f1", // indigo-500
  "#14b8a6", // teal-500
  "#64748b", // slate-500
  "#3b82f6", // blue-500
  "#0284c7", // sky-600
];

const chartConfig = {
  count: {
    label: "강좌수",
  },
} satisfies ChartConfig;

export function DistributionCharts({
  methodData,
  creditData,
  totalCourses,
}: DistributionChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 1. 수업방법 유형 분포 (도넛 차트) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            수업방법 유형 분포
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            수업유형별 개설 강좌 수와 비율
          </p>
        </div>

        {methodData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            표시할 데이터가 없습니다
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative mx-auto h-56 w-full max-w-[260px]">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <PieChart>
                  <ChartTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as MethodStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                          <span className="font-semibold text-slate-900">
                            {item.method}
                          </span>
                          <span className="text-slate-500"> · </span>
                          <span className="font-medium text-blue-600">
                            {item.count.toLocaleString("ko-KR")}개 ({item.ratio}
                            %)
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Pie
                    data={methodData}
                    dataKey="count"
                    nameKey="method"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {methodData.map((entry, idx) => (
                      <Cell
                        key={entry.method}
                        fill={PALETTE[idx % PALETTE.length]}
                        className="transition-opacity hover:opacity-80"
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-slate-500">총 강좌수</span>
                <span className="text-2xl font-bold tracking-tight text-slate-900">
                  {totalCourses.toLocaleString("ko-KR")}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
              {methodData.map((item, idx) => (
                <div
                  key={item.method}
                  className="flex items-center justify-between rounded-md px-2 py-1 text-xs"
                >
                  <span className="flex items-center gap-2 truncate text-slate-700">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: PALETTE[idx % PALETTE.length],
                      }}
                    />
                    <span className="truncate">{item.method}</span>
                  </span>
                  <span className="ml-2 shrink-0 text-slate-500">
                    {item.count.toLocaleString("ko-KR")}개 ({item.ratio}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. 학점 구성 비율 (파이 차트) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            학점 구성 비율
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            학점 단위별 개설 강좌 분포
          </p>
        </div>

        {creditData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            표시할 데이터가 없습니다
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mx-auto h-56 w-full max-w-[260px]">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <PieChart>
                  <ChartTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as CreditStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                          <span className="font-semibold text-slate-900">
                            {item.creditLabel}
                          </span>
                          <span className="text-slate-500"> · </span>
                          <span className="font-medium text-blue-600">
                            {item.count.toLocaleString("ko-KR")}개 강좌 (
                            {item.ratio}%)
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Pie
                    data={creditData}
                    dataKey="count"
                    nameKey="creditLabel"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    paddingAngle={1.5}
                    strokeWidth={0}
                  >
                    {creditData.map((entry, idx) => (
                      <Cell
                        key={entry.creditLabel}
                        fill={PALETTE[idx % PALETTE.length]}
                        className="transition-opacity hover:opacity-80"
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>

            <div className="grid grid-cols-1 gap-1.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
              {creditData.map((item, idx) => (
                <div
                  key={item.creditLabel}
                  className="flex items-center justify-between rounded-md px-2 py-1 text-xs"
                >
                  <span className="flex items-center gap-2 truncate text-slate-700">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: PALETTE[idx % PALETTE.length],
                      }}
                    />
                    <span className="truncate">{item.creditLabel}</span>
                  </span>
                  <span className="ml-2 shrink-0 text-slate-500">
                    {item.count.toLocaleString("ko-KR")}개 ({item.ratio}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
