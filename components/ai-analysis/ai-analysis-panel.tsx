"use client";

import { useCompletion } from "@ai-sdk/react";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Download, Loader2, RefreshCw, Sparkles, Square, X } from "lucide-react";

import { ANALYSIS_MODEL } from "@/lib/ai";

import { Button } from "@/components/ui/button";

interface AiAnalysisPanelProps {
  college?: string;
  dept?: string;
}

export function AiAnalysisPanel({ college, dept }: AiAnalysisPanelProps) {
  const [open, setOpen] = useState(false);
  const [cachedReport, setCachedReport] = useState<string | null>(null);
  const [scopeChangedNotice, setScopeChangedNotice] = useState(false);
  const [copied, setCopied] = useState(false);

  const scopeLabel =
    college && dept
      ? `전체 > ${college} > ${dept}`
      : college
        ? `전체 > ${college}`
        : "전체";

  const storageKey = `ai-analysis:${college || "ALL"}:${dept || "ALL"}`;

  const {
    completion,
    isLoading,
    error,
    complete,
    stop,
    setCompletion,
  } = useCompletion({
    api: "/api/analyze",
    streamProtocol: "text",
    onFinish: (_prompt, finalCompletion) => {
      if (finalCompletion) {
        try {
          sessionStorage.setItem(storageKey, finalCompletion);
          setCachedReport(finalCompletion);
        } catch {
          // sessionStorage 접근 불가 시 무시
        }
      }
    },
  });

  // 범위(college, dept)가 바뀌면 이전 결과 초기화 및 안내 표시
  useEffect(() => {
    stop();
    setCompletion("");
    setScopeChangedNotice(false);

    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        setCachedReport(saved);
      } else {
        setCachedReport(null);
        if (open) {
          setScopeChangedNotice(true);
        }
      }
    } catch {
      setCachedReport(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const runAnalysis = async () => {
    setScopeChangedNotice(false);
    setCachedReport(null);
    setCompletion("");
    await complete("", {
      body: { college, dept },
    });
  };

  const handleOpenAndAnalyze = async () => {
    setOpen(true);

    if (isLoading) return;

    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        setCachedReport(saved);
        setScopeChangedNotice(false);
        return;
      }
    } catch {
      // ignore
    }

    await runAnalysis();
  };

  const displayContent = completion || cachedReport || "";

  const handleCopy = async () => {
    if (!displayContent) return;
    try {
      await navigator.clipboard.writeText(displayContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 권한 거부 시 무시
    }
  };

  const handleDownload = () => {
    if (!displayContent || isLoading) return;

    const now = new Date();
    const kstParts = new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(now)
      .reduce<Record<string, string>>((acc, part) => {
        if (part.type !== "literal") acc[part.type] = part.value;
        return acc;
      }, {});

    const generatedAt = `${kstParts.year}-${kstParts.month}-${kstParts.day} ${kstParts.hour}:${kstParts.minute}`;
    const fileTimestamp = `${kstParts.year}${kstParts.month}${kstParts.day}_${kstParts.hour}${kstParts.minute}`;

    const scopeTitle =
      college && dept
        ? `${college} > ${dept}`
        : college
          ? college
          : "전체";

    const rawScopeForFile =
      college && dept ? `${college}_${dept}` : college ? college : "전체";
    const safeScopeForFile = rawScopeForFile.replace(/[\\/:*?"<>|\s]+/g, "_");

    const frontMatter = [
      "---",
      `title: ${scopeTitle} AI 강의 분석 보고서`,
      `scope: ${scopeLabel}`,
      `model: ${ANALYSIS_MODEL}`,
      `generated_at: ${generatedAt}`,
      "---",
      "",
      "",
    ].join("\n");

    const blob = new Blob([frontMatter + displayContent], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AI강의분석_${safeScopeForFile}_${fileTimestamp}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <Button
          type="button"
          onClick={handleOpenAndAnalyze}
          disabled={isLoading}
          className="rounded-lg bg-brand-navy px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-navy-dark disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              분석 중…
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              AI 강의 분석
            </>
          )}
        </Button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="AI 강의 분석"
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                  AI 강의 분석
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  분석 범위: {scopeLabel}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  disabled={isLoading || !displayContent}
                  className="border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  {copied ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      복사
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  disabled={isLoading || !displayContent}
                  className="border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  MD 다운로드
                </Button>
                {isLoading ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => stop()}
                    className="border-slate-200 text-slate-700"
                  >
                    <Square className="mr-1.5 h-3.5 w-3.5 fill-current" />
                    중지
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={runAnalysis}
                    className="border-slate-200 text-slate-700 hover:bg-slate-100"
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    다시 분석
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="닫기"
                  className="ml-1 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <p className="font-medium">
                    분석 중 오류가 발생했습니다: {error.message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={runAnalysis}
                    className="mt-3 border-red-200 bg-white text-red-700 hover:bg-red-50"
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    다시 시도
                  </Button>
                </div>
              )}

              {isLoading && !displayContent && (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>강좌 데이터를 분석하고 있습니다…</span>
                  </div>
                  <div className="space-y-3">
                    <div className="skeleton-shimmer h-6 w-3/4 rounded-md" />
                    <div className="skeleton-shimmer h-4 w-full rounded" />
                    <div className="skeleton-shimmer h-4 w-5/6 rounded" />
                    <div className="skeleton-shimmer h-28 w-full rounded-xl" />
                    <div className="skeleton-shimmer h-4 w-2/3 rounded" />
                  </div>
                </div>
              )}

              {!isLoading && !error && scopeChangedNotice && !displayContent && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-12 text-center">
                  <p className="text-sm text-slate-600">
                    새 범위로 다시 분석하려면 버튼을 눌러 주세요
                  </p>
                  <Button
                    type="button"
                    onClick={runAnalysis}
                    className="mt-4 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    이 범위 분석하기
                  </Button>
                </div>
              )}

              {displayContent && (
                <div className="prose prose-slate prose-sm max-w-none pb-4 prose-headings:font-bold prose-h1:text-xl prose-h2:text-base prose-table:text-xs">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {displayContent}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
