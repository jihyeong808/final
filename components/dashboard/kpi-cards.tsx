import { BookOpen, Globe, TrendingUp, Users } from "lucide-react";

import type { DashboardKpis } from "@/lib/dashboard";

interface KpiCardsProps {
  kpis: DashboardKpis;
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const items = [
    {
      label: "총 강좌수",
      value: `${kpis.totalCourses.toLocaleString("ko-KR")}개`,
      sub: "개설 분반 기준",
      icon: BookOpen,
      iconBg: "bg-blue-50 text-blue-600",
    },
    {
      label: "총 수강인원",
      value: `${kpis.totalEnrolled.toLocaleString("ko-KR")}명`,
      sub: `정원 ${kpis.totalCapacity.toLocaleString("ko-KR")}명 중`,
      icon: Users,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "평균 수강률",
      value: `${kpis.avgFillRate.toFixed(1)}%`,
      sub: "수강인원 ÷ 수강정원",
      icon: TrendingUp,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      label: "원어강의 비율",
      value: `${kpis.foreignRate.toFixed(1)}%`,
      sub: `원어강의 ${kpis.foreignCourses.toLocaleString("ko-KR")}개`,
      icon: Globe,
      iconBg: "bg-violet-50 text-violet-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {item.label}
              </span>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {item.value}
            </div>
            <p className="mt-1 text-xs text-slate-500">{item.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
