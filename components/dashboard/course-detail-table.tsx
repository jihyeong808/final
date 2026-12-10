"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CourseRow } from "@/lib/dashboard";

interface CourseDetailTableProps {
  courses: CourseRow[];
}

type SortKey =
  | "학수번호"
  | "교과목명"
  | "학과"
  | "이수구분"
  | "학점"
  | "담당교수"
  | "시간"
  | "수업방법"
  | "원어"
  | "수강인원"
  | "수강률";

type SortDir = "asc" | "desc";

const PAGE_SIZE = 20;

export function CourseDetailTable({ courses }: CourseDetailTableProps) {
  const searchParams = useSearchParams();
  const queryQ = searchParams.get("q") ?? "";

  const [search, setSearch] = useState(queryQ);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("학수번호");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(queryQ);
    setPage(1);
  }, [queryQ]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      const cat = c.이수구분?.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (categoryFilter !== "ALL" && (c.이수구분?.trim() || "미정") !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const title = c.교과목명?.toLowerCase() ?? "";
      const prof = c.담당교수?.toLowerCase() ?? "";
      return title.includes(q) || prof.includes(q);
    });
  }, [courses, search, categoryFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const rateA = a.정원 > 0 ? a.수강 / a.정원 : 0;
      const rateB = b.정원 > 0 ? b.수강 / b.정원 : 0;

      let cmp = 0;
      switch (sortKey) {
        case "학수번호":
          cmp = (a.학수번호 || "").localeCompare(b.학수번호 || "");
          break;
        case "교과목명":
          cmp = (a.교과목명 || "").localeCompare(b.교과목명 || "", "ko");
          break;
        case "학과":
          cmp = (a["학과(부)"] || "").localeCompare(b["학과(부)"] || "", "ko");
          break;
        case "이수구분":
          cmp = (a.이수구분 || "").localeCompare(b.이수구분 || "", "ko");
          break;
        case "학점":
          cmp = a.학점 - b.학점;
          break;
        case "담당교수":
          cmp = (a.담당교수 || "").localeCompare(b.담당교수 || "", "ko");
          break;
        case "시간":
          cmp = (a["시간표(교시)"] || "").localeCompare(
            b["시간표(교시)"] || "",
            "ko"
          );
          break;
        case "수업방법":
          cmp = (a.수업유형 || "").localeCompare(b.수업유형 || "", "ko");
          break;
        case "원어":
          cmp = (a.원어강의 || "").localeCompare(b.원어강의 || "");
          break;
        case "수강인원":
          cmp = a.수강 - b.수강;
          break;
        case "수강률":
          cmp = rateA - rateB;
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="ml-1 inline h-3.5 w-3.5 text-slate-400" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="ml-1 inline h-3.5 w-3.5 text-blue-600" />
    ) : (
      <ArrowDown className="ml-1 inline h-3.5 w-3.5 text-blue-600" />
    );
  };

  return (
    <div
      id="course-detail-table"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            상세 강좌정보
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            총 {sorted.length.toLocaleString("ko-KR")}개 강좌
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="교과목명, 교수명 검색"
              className="h-auto w-full border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0 sm:w-52"
            />
          </div>

          <Select
            value={categoryFilter}
            onValueChange={(val) => {
              setCategoryFilter(val ?? "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm sm:w-40">
              <SelectValue placeholder="이수구분 전체" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">이수구분 전체</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          표시할 데이터가 없습니다
        </div>
      ) : (
        <>
          <div className="max-h-[560px] overflow-auto rounded-lg border border-slate-200">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-slate-50">
                <TableRow className="hover:bg-slate-50">
                  {(
                    [
                      ["학수번호", "교과목번호-분반"],
                      ["교과목명", "교과목명"],
                      ["학과", "학과"],
                      ["이수구분", "이수구분"],
                      ["학점", "학점"],
                      ["담당교수", "담당교수"],
                      ["시간", "요일/시간"],
                      ["수업방법", "수업방법"],
                      ["원어", "원어"],
                      ["수강인원", "수강인원/정원"],
                      ["수강률", "수강률"],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <TableHead
                      key={key}
                      onClick={() => handleSort(key)}
                      className="cursor-pointer select-none whitespace-nowrap font-semibold text-slate-700 hover:text-slate-900"
                    >
                      {label}
                      {renderSortIcon(key)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((course) => {
                  const fillRate =
                    course.정원 > 0 ? (course.수강 / course.정원) * 100 : 0;
                  const rateColor =
                    fillRate >= 100
                      ? "font-semibold text-red-600"
                      : fillRate >= 80
                        ? "font-semibold text-blue-600"
                        : "text-slate-600";
                  const isForeign =
                    course.원어강의 &&
                    course.원어강의.trim().toUpperCase() !== "N";

                  return (
                    <TableRow key={course.순번} className="hover:bg-slate-50/80">
                      <TableCell className="whitespace-nowrap font-mono text-xs text-slate-500">
                        {course.학수번호 || "-"}
                      </TableCell>
                      <TableCell className="min-w-[160px] font-medium text-slate-900">
                        {course.교과목명}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-slate-600">
                        {course["학과(부)"] || "-"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className="bg-slate-100 text-slate-700 hover:bg-slate-100"
                        >
                          {course.이수구분 || "미정"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center text-slate-600">
                        {course.학점}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-slate-700">
                        {course.담당교수 || "미정"}
                      </TableCell>
                      <TableCell className="min-w-[180px] text-xs text-slate-600">
                        {course["시간표(교시)"] || "미정"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="border-slate-200 text-slate-600"
                        >
                          {course.수업유형 || "미정"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        {isForeign ? (
                          <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-50">
                            원어
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-slate-700">
                        {course.수강.toLocaleString("ko-KR")} /{" "}
                        {course.정원.toLocaleString("ko-KR")}
                      </TableCell>
                      <TableCell className={`whitespace-nowrap text-right ${rateColor}`}>
                        {fillRate.toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
            <span>
              {safePage} / {totalPages} 페이지
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
              >
                이전
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
              >
                다음
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
