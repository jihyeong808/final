"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type {
  DayStat,
  PeriodStatsResult,
  ProfessorStat,
} from "@/lib/dashboard";

interface DetailChartsProps {
  professors: ProfessorStat[];
  days: DayStat[];
  periodStats: PeriodStatsResult;
}

const professorConfig = {
  count: { label: "강좌수", color: "#1E3A8A" },
} satisfies ChartConfig;

const dayConfig = {
  count: { label: "강좌수", color: "#6366f1" },
} satisfies ChartConfig;

const periodConfig = {
  count: { label: "강좌수", color: "#0ea5e9" },
} satisfies ChartConfig;

export function DetailCharts({
  professors,
  days,
  periodStats,
}: DetailChartsProps) {
  return (
    <div className="space-y-4">
      {/* 1. 담당 교수별 강좌 수 (TOP 8) - 전체 너비 */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            담당 교수별 강좌 수 (TOP 8)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            개설 강좌 수가 많은 상위 8명 (공동 강의는 각 교수에게 1건씩 반영)
          </p>
        </div>

        {professors.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            표시할 데이터가 없습니다
          </div>
        ) : (
          <ChartContainer config={professorConfig} className="h-72 w-full">
            <BarChart
              data={professors}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 12, bottom: 4 }}
            >
              <CartesianGrid
                horizontal={false}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="professor"
                width={80}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#334155", fontSize: 12 }}
              />
              <ChartTooltip
                cursor={{ fill: "#f1f5f9" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as ProfessorStat;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                      <span className="font-semibold text-slate-900">
                        {item.professor}
                      </span>
                      <span className="text-slate-500"> · </span>
                      <span className="font-medium text-blue-600">
                        {item.count.toLocaleString("ko-KR")}개 강좌 (총 수강인원{" "}
                        {item.totalEnrolled.toLocaleString("ko-KR")}명)
                      </span>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[0, 6, 6, 0]}
                barSize={22}
                activeBar={{ fill: "#1d4ed8" }}
              />
            </BarChart>
          </ChartContainer>
        )}
      </div>

      {/* 2. 요일별 수업 강좌수 & 3. 시간별 강좌 수 (데스크톱 2열, 모바일 1열) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              요일별 수업 강좌수
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              요일별 개설 강좌 수 (복수 요일 강의는 요일마다 집계)
            </p>
          </div>

          {days.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              표시할 데이터가 없습니다
            </div>
          ) : (
            <ChartContainer config={dayConfig} className="h-64 w-full">
              <BarChart
                data={days}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="day"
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
                    const item = payload[0].payload as DayStat;
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                        <span className="font-semibold text-slate-900">
                          {item.dayLabel}
                        </span>
                        <span className="text-slate-500"> · </span>
                        <span className="font-medium text-indigo-600">
                          {item.count.toLocaleString("ko-KR")}개 강좌
                        </span>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="var(--color-count)"
                  radius={[6, 6, 0, 0]}
                  activeBar={{ fill: "#4f46e5" }}
                />
              </BarChart>
            </ChartContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              시간별 강좌 수
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              1~12교시 기준 시간대별 개설 강좌 분포
            </p>
          </div>

          {periodStats.slots.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              표시할 데이터가 없습니다
            </div>
          ) : (
            <>
              <ChartContainer config={periodConfig} className="h-64 w-full">
                <AreaChart
                  data={periodStats.slots}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="periodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                  />
                  <ChartTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as {
                        label: string;
                        timeLabel: string;
                        count: number;
                      };
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
                          <span className="font-semibold text-slate-900">
                            {item.label}({item.timeLabel})
                          </span>
                          <span className="text-slate-500"> · </span>
                          <span className="font-medium text-sky-600">
                            {item.count.toLocaleString("ko-KR")}개 강좌
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    fill="url(#periodFill)"
                    activeDot={{ r: 5, fill: "#0284c7" }}
                  />
                </AreaChart>
              </ChartContainer>
              {periodStats.undecidedCount > 0 && (
                <p className="mt-2 text-right text-xs text-slate-400">
                  시간 미정 {periodStats.undecidedCount.toLocaleString("ko-KR")}개
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
