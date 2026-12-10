"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  X,
} from "lucide-react";

import { Mascot } from "@/components/mascot";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

const STORAGE_KEY = "ai-chat-messages";
const BUBBLE_DISMISSED_KEY = "ai-chat-bubble-dismissed";

const EXAMPLE_PROMPTS = [
  "화요일 오후 3학점 교양 추천해줘",
  "원어강의 중 수강 여유 있는 강좌",
  "금요일 수업 없는 전공선택 과목",
  "비대면 수업 강좌 알려줘",
];

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

function hasActiveToolCall(message: UIMessage): boolean {
  return message.parts.some(
    (p) =>
      p.type.startsWith("tool-") &&
      "state" in p &&
      (p.state === "input-streaming" || p.state === "input-available")
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [showIntroBubble, setShowIntroBubble] = useState(false);
  const isMobile = useIsMobile();
  const searchParams = useSearchParams();
  const college = searchParams.get("college")?.trim() || undefined;
  const dept = searchParams.get("dept")?.trim() || undefined;

  const scopeLabel =
    college && dept
      ? `전체 > ${college} > ${dept}`
      : college
        ? `전체 > ${college}`
        : "전체";

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { college, dept },
      }),
    [college, dept]
  );

  const {
    messages,
    setMessages,
    sendMessage,
    status,
    stop,
    error,
    regenerate,
  } = useChat({ transport });

  const isStreaming = status === "submitted" || status === "streaming";
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hydratedRef = useRef(false);

  // sessionStorage에서 대화 내역 복원
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UIMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [setMessages]);

  // 대화 내역 sessionStorage 저장
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  // 상단 버튼 클릭 이벤트 수신
  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("open-ai-chat", handleOpen);
    return () => window.removeEventListener("open-ai-chat", handleOpen);
  }, []);

  // 첫 방문 말풍선 4초간 표시
  useEffect(() => {
    try {
      if (sessionStorage.getItem(BUBBLE_DISMISSED_KEY)) return;
      setShowIntroBubble(true);
      const timer = setTimeout(() => {
        setShowIntroBubble(false);
        sessionStorage.setItem(BUBBLE_DISMISSED_KEY, "1");
      }, 4000);
      return () => clearTimeout(timer);
    } catch {
      // ignore
    }
  }, []);

  // 새 메시지 시 맨 아래로 자동 스크롤
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  const handleSend = (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isStreaming) return;
    sendMessage({ text: content });
    if (!text) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleReset = () => {
    stop();
    setMessages([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  };

  const chatBody = (
    <div className="flex h-full flex-col bg-white">
      {/* 헤더 */}
      <div className="flex items-center justify-between bg-brand-navy px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="rounded-full bg-white p-0.5">
            <Mascot size={36} variant="face" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <span>횃불이 AI 강의 추천</span>
              <span className="inline-flex items-center gap-1 text-xs font-normal text-white/85">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                온라인
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-white/75">
              범위: {scopeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleReset}
            title="대화 초기화"
            aria-label="대화 초기화"
            className="rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="닫기"
            aria-label="닫기"
            className="rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 메시지 영역 */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center space-y-4 text-center">
            <Mascot size={120} variant="full" />
            <p className="text-sm font-medium text-slate-700">
              안녕! 나는 횃불이야. 원하는 조건을 말해 주면 강좌를 찾아 줄게!
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="rounded-full border border-brand-navy/20 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 transition-colors hover:bg-brand-sky hover:text-brand-navy"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === "user";
            const text = getMessageText(m);
            const toolRunning = !isUser && hasActiveToolCall(m);

            return (
              <div
                key={m.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                {toolRunning && (
                  <span className="mb-1 ml-9 text-[11px] text-slate-400">
                    강좌 검색 중…
                  </span>
                )}
                {text && (
                  <div
                    className={`flex items-start gap-2 ${isUser ? "justify-end" : "justify-start"} w-full`}
                  >
                    {!isUser && (
                      <div className="mt-0.5 shrink-0 rounded-full border border-slate-200 bg-white p-0.5">
                        <Mascot size={28} variant="face" />
                      </div>
                    )}
                    <div
                      className={
                        isUser
                          ? "max-w-[85%] rounded-2xl rounded-br-sm bg-brand-navy px-3.5 py-2 text-sm text-white"
                          : "max-w-[85%] rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5 text-sm text-slate-800"
                      }
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{text}</p>
                      ) : (
                        <div className="prose prose-slate prose-sm max-w-none overflow-x-auto prose-p:my-1 prose-table:my-2 prose-table:text-xs">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {text}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {isStreaming && (
          <div className="flex items-center gap-2">
            <div className="shrink-0 rounded-full border border-slate-200 bg-white p-0.5">
              <Mascot size={28} variant="face" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2 text-xs text-slate-600">
              <span>횃불이가 강좌를 찾는 중…</span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => stop()}
              className="h-7 border-slate-200 px-2 text-xs text-slate-600"
            >
              <Square className="mr-1 h-3 w-3 fill-current" />
              중지
            </Button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p className="font-medium">앗, 횃불이가 잠깐 길을 잃었어요</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => regenerate()}
              className="mt-2 h-7 border-red-200 bg-white text-xs text-red-700 hover:bg-red-50"
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              다시 시도
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 입력창 */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="원하는 강좌 조건을 입력하세요…"
            className="max-h-24 flex-1 resize-none bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <Button
            type="button"
            size="sm"
            onClick={() => handleSend()}
            disabled={!input.trim() || isStreaming}
            className="h-8 w-8 shrink-0 rounded-lg bg-blue-600 p-0 text-white hover:bg-blue-700 disabled:opacity-40"
            aria-label="보내기"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 오른쪽 아래 떠 있는 원형 버튼 (60px) */}
      <div className="fixed right-6 bottom-6 z-40">
        {showIntroBubble && !open && (
          <div className="absolute right-0 bottom-[72px] w-max rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-md">
            궁금한 강좌, 횃불이에게 물어봐!
          </div>
        )}
        <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-brand-navy/30" />
        <button
          type="button"
          onClick={() => {
            setShowIntroBubble(false);
            try {
              sessionStorage.setItem(BUBBLE_DISMISSED_KEY, "1");
            } catch {
              // ignore
            }
            setOpen((prev) => !prev);
          }}
          aria-label="횃불이 AI 강의 추천 챗봇 열기"
          className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-brand-navy bg-white shadow-lg transition-transform hover:scale-105"
        >
          <Mascot size={48} variant="face" />
        </button>
      </div>

      {/* 데스크톱: 오른쪽 아래 떠 있는 패널 (400x600) */}
      {open && !isMobile && (
        <div className="fixed right-6 bottom-24 z-50 flex h-[600px] w-[400px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {chatBody}
        </div>
      )}

      {/* 모바일: 전체 화면 Sheet */}
      {isMobile && (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="right" className="w-full p-0 sm:max-w-full">
            <SheetTitle className="sr-only">AI 강의 추천</SheetTitle>
            {chatBody}
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}
