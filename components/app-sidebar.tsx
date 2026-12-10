"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, LayoutGrid, Search, X } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export interface CollegeMenu {
  college: string;
  departments: string[];
  count: number;
}

interface AppSidebarProps {
  colleges: CollegeMenu[];
  totalCount: number;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return <>{text}</>;

  const indexMap: number[] = [];
  let stripped = "";
  for (let i = 0; i < text.length; i++) {
    if (!/\s/.test(text[i])) {
      indexMap.push(i);
      stripped += text[i].toLowerCase();
    }
  }

  const matchStart = stripped.indexOf(normalizedQuery);
  if (matchStart === -1) return <>{text}</>;

  const origStart = indexMap[matchStart];
  const origEnd = indexMap[matchStart + normalizedQuery.length - 1] + 1;

  return (
    <>
      {text.slice(0, origStart)}
      <span className="font-semibold text-blue-600">
        {text.slice(origStart, origEnd)}
      </span>
      {text.slice(origEnd)}
    </>
  );
}

export function AppSidebar({ colleges, totalCount }: AppSidebarProps) {
  const searchParams = useSearchParams();
  const currentCollege = searchParams.get("college");
  const currentDept = searchParams.get("dept");
  const isAllActive = !currentCollege && !currentDept;

  const [inputValue, setInputValue] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(inputValue);
    }, 150);
    return () => clearTimeout(timer);
  }, [inputValue]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setInputValue("");
        setDebouncedQuery("");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const normalizedQuery = normalizeText(debouncedQuery);

  const filteredColleges = useMemo(() => {
    if (!normalizedQuery) return colleges;

    return colleges
      .map((item) => {
        const collegeMatches = normalizeText(item.college).includes(
          normalizedQuery
        );
        if (collegeMatches) {
          return item;
        }
        const matchingDepts = item.departments.filter((dept) =>
          normalizeText(dept).includes(normalizedQuery)
        );
        if (matchingDepts.length > 0) {
          return { ...item, departments: matchingDepts };
        }
        return null;
      })
      .filter((item): item is CollegeMenu => item !== null);
  }, [colleges, normalizedQuery]);

  return (
    <Sidebar className="border-r border-slate-200 bg-white shadow-none">
      <SidebarHeader className="gap-3 bg-white px-4 pt-5 pb-0">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
        >
          <img
            src="/INU.png"
            alt="INU"
            className="h-6 w-6 shrink-0 object-contain"
          />
          <span>시간표 대시보드</span>
        </Link>

        <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <Input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="대학 또는 학과 검색"
            className="h-auto border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue("");
                setDebouncedQuery("");
                inputRef.current?.focus();
              }}
              aria-label="검색어 지우기"
              className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="border-b border-slate-200 pb-2.5">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <Link
                    href="/"
                    className="flex items-center justify-between"
                  />
                }
                isActive={isAllActive}
                className={
                  isAllActive
                    ? "rounded-md bg-brand-sky px-2.5 py-2 text-sm font-medium text-brand-navy hover:bg-brand-sky hover:text-brand-navy data-[active=true]:bg-brand-sky data-[active=true]:text-brand-navy"
                    : "rounded-md px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4" />
                  <span>전체</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarHeader>

      <SidebarContent className="overflow-y-auto bg-white px-2 py-3 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.200)_transparent]">
        <SidebarGroup>
          {filteredColleges.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              검색 결과가 없습니다
            </div>
          ) : (
            <SidebarMenu className="space-y-1.5">
              {filteredColleges.map(({ college, departments, count }) => (
                <Collapsible
                  key={`${college}-${normalizedQuery ? "search" : "default"}`}
                  defaultOpen={true}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger
                      render={
                        <SidebarMenuButton className="rounded-md px-2.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 hover:text-slate-900" />
                      }
                    >
                      <span className="truncate">
                        <HighlightText text={college} query={debouncedQuery} />
                      </span>
                      <ChevronRight className="ml-auto h-4 w-4 text-slate-400 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="ml-3 border-l border-slate-200 pl-2.5 pt-1 pb-1">
                        {departments.map((dept) => {
                          const isActive =
                            currentCollege === college && currentDept === dept;
                          const href = `/?college=${encodeURIComponent(
                            college
                          )}&dept=${encodeURIComponent(dept)}`;

                          return (
                            <SidebarMenuSubItem key={`${college}-${dept}`}>
                              <SidebarMenuSubButton
                                render={<Link href={href} />}
                                isActive={isActive}
                                className={
                                  isActive
                                    ? "rounded-md bg-brand-sky text-sm font-medium text-brand-navy hover:bg-brand-sky hover:text-brand-navy data-[active=true]:bg-brand-sky data-[active=true]:text-brand-navy"
                                    : "rounded-md text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                }
                              >
                                <HighlightText
                                  text={dept}
                                  query={debouncedQuery}
                                />
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          )}
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
