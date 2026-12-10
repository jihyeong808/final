"use client";

import { Mascot } from "@/components/mascot";
import { Button } from "@/components/ui/button";

export function ChatOpenButton() {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => window.dispatchEvent(new CustomEvent("open-ai-chat"))}
      className="rounded-lg border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-100 hover:text-slate-900"
    >
      <Mascot size={20} variant="face" className="mr-2" />
      AI 강의 추천
    </Button>
  );
}
