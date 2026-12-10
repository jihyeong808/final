"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CategoryStat } from "@/lib/dashboard";

interface CategoryChartsProps {
  data: CategoryStat[];
}

const countChartConfig = {
  count: {
    label: "강좌수",
    color: "#1E3A8A",
  },
} satisfies ChartConfig;

const avgChartConfig = {
  avgEnrolled: {
    label: "평균 수강인원",
    color: "#0ea5e9",
  },
} satisfies ChartConfig;

export function CategoryCharts({ data }: CategoryChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            이수구분별 강좌수
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            이수구분별 개설 분반 수와 전체 대비 비율
          </p>
        </div>

        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            표시할 데이터가 없습니다
          </div>
        ) : (
          <ChartContainer config={countChartConfig} className="h-64 w-full">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis
                dataKey="category"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <ChartTooltip
                cursor={{ fill: "#f1f5f9" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as CategoryStat;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                      <span className="font-semibold text-slate-900">
                        {item.category}
                      </span>
                      <span className="text-slate-500"> · </span>
                      <span className="font-medium text-blue-600">
                        {item.count.toLocaleString("ko-KR")}개 강좌 ({item.ratio}%)
                      </span>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[6, 6, 0, 0]}
                activeBar={{ fill: "#1d4ed8" }}
              />
            </BarChart>
          </ChartContainer>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            이수구분별 평균 수강인원
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            이수구분별 분반당 평균 수강인원
          </p>
        </div>

        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            표시할 데이터가 없습니다
          </div>
        ) : (
          <ChartContainer config={avgChartConfig} className="h-64 w-full">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis
                dataKey="category"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <ChartTooltip
                cursor={{ fill: "#f1f5f9" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as CategoryStat;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                      <span className="font-semibold text-slate-900">
                        {item.category}
                      </span>
                      <span className="text-slate-500"> · </span>
                      <span className="font-medium text-sky-600">
                        평균 {item.avgEnrolled.toFixed(1)}명 (강좌{" "}
                        {item.count.toLocaleString("ko-KR")}개)
                      </span>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="avgEnrolled"
                fill="var(--color-avgEnrolled)"
                radius={[6, 6, 0, 0]}
                activeBar={{ fill: "#0284c7" }}
              />
            </BarChart>
          </ChartContainer>
        )}
      </div>
    </div>
  );
}
