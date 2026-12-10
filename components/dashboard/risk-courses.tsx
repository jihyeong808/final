"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type RiskCourseItem,
  type RiskCoursesResult,
} from "@/lib/dashboard";

interface RiskCoursesProps {
  data: RiskCoursesResult;
}

const INITIAL_LIMIT = 6;

function RiskCourseGrid({
  items,
  variant,
  onSelectCourse,
}: {
  items: RiskCourseItem[];
  variant: "over" | "low";
  onSelectCourse: (title: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        해당하는 강좌가 없습니다
      </div>
    );
  }

  const visibleItems = expanded ? items : items.slice(0, INITIAL_LIMIT);
  const hasMore = items.length > INITIAL_LIMIT;
  const barColor = variant === "over" ? "bg-red-500" : "bg-amber-400";
  const rateColor = variant === "over" ? "text-red-600" : "text-amber-600";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectCourse(item.title)}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-blue-300 hover:shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="line-clamp-1 text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <span
                  className={`shrink-0 text-base font-bold tabular-nums ${rateColor}`}
                >
                  {item.fillRate.toFixed(1)}%
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">
                {item.dept} · {item.professor}
              </p>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] text-slate-500">
                  {item.schedule}
                </span>
                <Badge
                  variant="secondary"
                  className="shrink-0 bg-slate-100 text-[11px] text-slate-700 hover:bg-slate-100"
                >
                  {item.category}
                </Badge>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>수강인원 / 정원</span>
                  <span className="font-medium text-slate-800">
                    {item.enrolled.toLocaleString("ko-KR")} /{" "}
                    {item.capacity.toLocaleString("ko-KR")}명
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{
                      width: `${Math.min(100, Math.max(0, item.fillRate))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
            className="border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            {expanded ? (
              <>
                접기
                <ChevronUp className="ml-1.5 h-3.5 w-3.5" />
              </>
            ) : (
              <>
                더 보기 ({items.length - INITIAL_LIMIT}개 더 있음)
                <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

export function RiskCourses({ data }: RiskCoursesProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSelectCourse = (title: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("q", title);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });

    const el = document.getElementById("course-detail-table");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            과밀·폐강 위험 강좌
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            수강률 기준 100% 이상 / 30% 미만
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
            과밀 {data.overCourses.length.toLocaleString("ko-KR")}개
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">
            폐강 위험 {data.lowCourses.length.toLocaleString("ko-KR")}개
          </span>
        </div>
      </div>

      <Tabs defaultValue="over" className="w-full">
        <TabsList className="mb-4 bg-slate-100">
          <TabsTrigger value="over">
            과밀 ({data.overCourses.length.toLocaleString("ko-KR")})
          </TabsTrigger>
          <TabsTrigger value="low">
            폐강 위험 ({data.lowCourses.length.toLocaleString("ko-KR")})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="over">
          <RiskCourseGrid
            items={data.overCourses}
            variant="over"
            onSelectCourse={handleSelectCourse}
          />
        </TabsContent>

        <TabsContent value="low">
          <RiskCourseGrid
            items={data.lowCourses}
            variant="low"
            onSelectCourse={handleSelectCourse}
          />
        </TabsContent>
      </Tabs>

      {data.noCapacityCount > 0 && (
        <p className="mt-3 text-right text-xs text-slate-400">
          정원 정보 없음 {data.noCapacityCount.toLocaleString("ko-KR")}개
        </p>
      )}
    </div>
  );
}
