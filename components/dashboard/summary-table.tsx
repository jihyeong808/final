"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, ChevronRight } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { GroupSummariesResult, GroupSummaryRow } from "@/lib/dashboard";

interface SummaryTableProps {
  summary: GroupSummariesResult;
  selectedCollege?: string;
  selectedDept?: string;
}

type SortKey =
  | "default"
  | "name"
  | "deptCount"
  | "courseCount"
  | "totalEnrolled"
  | "avgEnrolled"
  | "avgFillRate"
  | "foreignRate"
  | "shareRatio";

type SortDir = "asc" | "desc";

const DOT_COLORS = [
  "#2563eb",
  "#0ea5e9",
  "#6366f1",
  "#14b8a6",
  "#64748b",
  "#3b82f6",
  "#0284c7",
];

function getFillBarColor(rate: number): string {
  if (rate >= 100) return "bg-red-500";
  if (rate >= 80) return "bg-blue-500";
  if (rate >= 50) return "bg-sky-400";
  return "bg-slate-300";
}

function BestBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600">
      최고
    </span>
  );
}

export function SummaryTable({
  summary,
  selectedCollege,
  selectedDept,
}: SummaryTableProps) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("default");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const mode: "college" | "dept" | "category" = selectedDept
    ? "category"
    : selectedCollege
      ? "dept"
      : "college";

  const firstColLabel =
    mode === "category" ? "이수구분" : mode === "dept" ? "학과" : "대학";
  const cardTitle =
    mode === "category"
      ? `${selectedDept} 이수구분별 강좌분석 요약`
      : mode === "dept"
        ? `${selectedCollege} 학과별 강좌분석 요약`
        : "대학별 강좌분석 요약";

  const isClickable = mode !== "category";
  const showMultiple = summary.rows.length >= 2;

  const maxStats = useMemo(() => {
    const rows = summary.rows;
    if (rows.length === 0) {
      return {
        courseCount: 0,
        totalEnrolled: 0,
        avgEnrolled: 0,
        avgFillRate: 0,
        foreignRate: 0,
        shareRatio: 0,
        topFillRow: null as GroupSummaryRow | null,
        topForeignRow: null as GroupSummaryRow | null,
      };
    }

    let topFillRow = rows[0];
    let topForeignRow = rows[0];

    for (const r of rows) {
      if (r.avgFillRate > topFillRow.avgFillRate) topFillRow = r;
      if (r.foreignRate > topForeignRow.foreignRate) topForeignRow = r;
    }

    return {
      courseCount: Math.max(...rows.map((r) => r.courseCount)),
      totalEnrolled: Math.max(...rows.map((r) => r.totalEnrolled)),
      avgEnrolled: Math.max(...rows.map((r) => r.avgEnrolled)),
      avgFillRate: Math.max(...rows.map((r) => r.avgFillRate)),
      foreignRate: Math.max(...rows.map((r) => r.foreignRate)),
      shareRatio: Math.max(...rows.map((r) => r.shareRatio)),
      topFillRow,
      topForeignRow,
    };
  }, [summary.rows]);

  const sortedRows = useMemo(() => {
    if (sortKey === "default") return summary.rows;
    const copy = [...summary.rows];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        cmp = a.name.localeCompare(b.name, "ko");
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [summary.rows, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const handleRowClick = (name: string) => {
    if (!isClickable) return;
    if (mode === "dept" && selectedCollege) {
      router.push(
        `/?college=${encodeURIComponent(selectedCollege)}&dept=${encodeURIComponent(name)}`
      );
    } else {
      router.push(`/?college=${encodeURIComponent(name)}`);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {cardTitle}
          </h2>
          {isClickable && (
            <p className="mt-0.5 text-xs text-slate-500">
              행을 클릭하면 해당 {firstColLabel}의 상세 현황으로 이동합니다
            </p>
          )}
        </div>

        {summary.rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {firstColLabel} {summary.rows.length}개
            </span>
            {maxStats.topFillRow && (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                평균 수강률 최고: {maxStats.topFillRow.name}{" "}
                {maxStats.topFillRow.avgFillRate.toFixed(1)}%
              </span>
            )}
            {maxStats.topForeignRow && (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700">
                원어강의 비율 최고: {maxStats.topForeignRow.name}{" "}
                {maxStats.topForeignRow.foreignRate.toFixed(1)}%
              </span>
            )}
          </div>
        )}
      </div>

      {summary.rows.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          표시할 데이터가 없습니다
        </div>
      ) : (
        <>
          {/* 데스크톱 테이블 */}
          <div className="hidden overflow-x-auto md:block">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="bg-slate-50 hover:bg-slate-50">
                  <TableHead
                    onClick={() => handleSort("name")}
                    className="w-[18%] cursor-pointer select-none font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center gap-1">
                      {firstColLabel}
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  {mode === "college" && (
                    <TableHead
                      onClick={() => handleSort("deptCount")}
                      className="w-[9%] cursor-pointer select-none text-right font-semibold text-slate-700"
                    >
                      <span className="inline-flex items-center justify-end gap-1">
                        학과 수
                        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                      </span>
                    </TableHead>
                  )}
                  <TableHead
                    onClick={() => handleSort("courseCount")}
                    className="w-[12%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      강좌수
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("totalEnrolled")}
                    className="w-[13%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      총 수강인원
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("avgEnrolled")}
                    className="w-[12%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      평균 수강인원
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("avgFillRate")}
                    className="w-[15%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      평균 수강률
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("foreignRate")}
                    className="w-[13%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      원어강의 비율
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("shareRatio")}
                    className="w-[8%] cursor-pointer select-none text-right font-semibold text-slate-700"
                  >
                    <span className="inline-flex items-center justify-end gap-1">
                      비중
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((row, idx) => {
                  const courseBarPct =
                    maxStats.courseCount > 0
                      ? (row.courseCount / maxStats.courseCount) * 100
                      : 0;
                  const dotColor = DOT_COLORS[idx % DOT_COLORS.length];

                  return (
                    <TableRow
                      key={row.name}
                      onClick={() => handleRowClick(row.name)}
                      className={`group transition-colors ${
                        isClickable
                          ? "cursor-pointer hover:bg-slate-50"
                          : "hover:bg-slate-50/50"
                      }`}
                    >
                      <TableCell className="truncate font-medium text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className="truncate">{row.name}</span>
                        </span>
                      </TableCell>
                      {mode === "college" && (
                        <TableCell className="text-right tabular-nums">
                          <span className="font-medium text-slate-900">
                            {row.deptCount.toLocaleString("ko-KR")}
                          </span>
                          <span className="ml-0.5 text-xs text-slate-400">
                            개
                          </span>
                        </TableCell>
                      )}
                      <TableCell className="relative text-right tabular-nums">
                        <div
                          className="pointer-events-none absolute inset-y-1 right-0 rounded bg-blue-50"
                          style={{ width: `${courseBarPct}%` }}
                        />
                        <span className="relative z-10">
                          {showMultiple &&
                            row.courseCount === maxStats.courseCount && (
                              <BestBadge />
                            )}
                          <span className="ml-1 font-medium text-slate-900">
                            {row.courseCount.toLocaleString("ko-KR")}
                          </span>
                          <span className="ml-0.5 text-xs text-slate-400">
                            개
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {showMultiple &&
                          row.totalEnrolled === maxStats.totalEnrolled && (
                            <BestBadge />
                          )}
                        <span className="ml-1 font-medium text-slate-900">
                          {row.totalEnrolled.toLocaleString("ko-KR")}
                        </span>
                        <span className="ml-0.5 text-xs text-slate-400">
                          명
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {showMultiple &&
                          row.avgEnrolled === maxStats.avgEnrolled && (
                            <BestBadge />
                          )}
                        <span className="ml-1 font-medium text-slate-900">
                          {row.avgEnrolled.toFixed(1)}
                        </span>
                        <span className="ml-0.5 text-xs text-slate-400">
                          명
                        </span>
                      </TableCell>
                      <TableCell
                        className="text-right tabular-nums"
                        title={`수강인원 ${row.totalEnrolled.toLocaleString("ko-KR")}명 / 정원 ${row.totalCapacity.toLocaleString("ko-KR")}명`}
                      >
                        <div className="flex flex-col items-end gap-1">
                          <div>
                            {showMultiple &&
                              row.avgFillRate === maxStats.avgFillRate && (
                                <BestBadge />
                              )}
                            <span className="ml-1 font-medium text-slate-900">
                              {row.avgFillRate.toFixed(1)}
                            </span>
                            <span className="ml-0.5 text-xs text-slate-400">
                              %
                            </span>
                          </div>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${getFillBarColor(row.avgFillRate)}`}
                              style={{
                                width: `${Math.min(100, Math.max(0, row.avgFillRate))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <div className="flex flex-col items-end gap-1">
                          <div>
                            {showMultiple &&
                              row.foreignRate === maxStats.foreignRate &&
                              row.foreignRate > 0 && <BestBadge />}
                            <span className="ml-1 font-medium text-slate-900">
                              {row.foreignRate.toFixed(1)}
                            </span>
                            <span className="ml-0.5 text-xs text-slate-400">
                              %
                            </span>
                          </div>
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-teal-500"
                              style={{
                                width: `${Math.min(100, Math.max(0, row.foreignRate))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-1">
                          <span>
                            <span className="font-medium text-slate-900">
                              {row.shareRatio.toFixed(1)}
                            </span>
                            <span className="ml-0.5 text-xs text-slate-400">
                              %
                            </span>
                          </span>
                          {isClickable && (
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
                          )}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              {showMultiple && (
                <TableFooter>
                  <TableRow className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900 hover:bg-slate-50">
                    <TableCell>{summary.total.name}</TableCell>
                    {mode === "college" && (
                      <TableCell className="text-right tabular-nums">
                        {summary.total.deptCount.toLocaleString("ko-KR")}
                        <span className="ml-0.5 text-xs font-normal text-slate-400">
                          개
                        </span>
                      </TableCell>
                    )}
                    <TableCell className="text-right tabular-nums">
                      {summary.total.courseCount.toLocaleString("ko-KR")}
                      <span className="ml-0.5 text-xs font-normal text-slate-400">
                        개
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.total.totalEnrolled.toLocaleString("ko-KR")}
                      <span className="ml-0.5 text-xs font-normal text-slate-400">
                        명
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.total.avgEnrolled.toFixed(1)}
                      <span className="ml-0.5 text-xs font-normal text-slate-400">
                        명
                      </span>
                    </TableCell>
                    <TableCell
                      className="text-right tabular-nums"
                      title={`수강인원 ${summary.total.totalEnrolled.toLocaleString("ko-KR")}명 / 정원 ${summary.total.totalCapacity.toLocaleString("ko-KR")}명`}
                    >
                      <div className="flex flex-col items-end gap-1">
                        <div>
                          {summary.total.avgFillRate.toFixed(1)}
                          <span className="ml-0.5 text-xs font-normal text-slate-400">
                            %
                          </span>
                        </div>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${getFillBarColor(summary.total.avgFillRate)}`}
                            style={{
                              width: `${Math.min(100, Math.max(0, summary.total.avgFillRate))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <div className="flex flex-col items-end gap-1">
                        <div>
                          {summary.total.foreignRate.toFixed(1)}
                          <span className="ml-0.5 text-xs font-normal text-slate-400">
                            %
                          </span>
                        </div>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-teal-500"
                            style={{
                              width: `${Math.min(100, Math.max(0, summary.total.foreignRate))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      100.0
                      <span className="ml-0.5 text-xs font-normal text-slate-400">
                        %
                      </span>
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>

          {/* 모바일 카드 리스트 */}
          <div className="space-y-3 md:hidden">
            {sortedRows.map((row, idx) => {
              const dotColor = DOT_COLORS[idx % DOT_COLORS.length];
              return (
                <div
                  key={row.name}
                  onClick={() => handleRowClick(row.name)}
                  className={`rounded-lg border border-slate-200 p-3.5 ${
                    isClickable ? "cursor-pointer active:bg-slate-50" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-slate-900">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      {row.name}
                    </span>
                    <span className="text-xs tabular-nums text-slate-600">
                      <strong className="font-semibold text-slate-900">
                        {row.courseCount.toLocaleString("ko-KR")}
                      </strong>
                      개
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">평균 수강률</span>
                      <span className="font-medium tabular-nums text-slate-900">
                        {row.avgFillRate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${getFillBarColor(row.avgFillRate)}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, row.avgFillRate))}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500">원어강의 비율</span>
                      <span className="font-medium tabular-nums text-slate-900">
                        {row.foreignRate.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
