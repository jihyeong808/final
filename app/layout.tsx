import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";

import { ChatWidget } from "@/components/ai-chat/chat-widget";
import { AppSidebar, type CollegeMenu } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createClient } from "@/lib/supabase/server";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "incheon university course dashboard",
  description: "Incheon University Course Dashboard",
};

async function getCollegeMenus(): Promise<{
  colleges: CollegeMenu[];
  totalCount: number;
}> {
  const supabase = await createClient();
  const collegeMap = new Map<string, { depts: Set<string>; count: number }>();
  let totalCount = 0;

  for (let from = 0; from < 5000; from += 1000) {
    const { data, error } = await supabase
      .from("course")
      .select('"대학(원)", "학과(부)"')
      .order("순번", { ascending: true })
      .range(from, from + 999);

    if (error || !data) {
      break;
    }

    for (const row of data) {
      totalCount += 1;
      const college = row["대학(원)"]?.trim();
      const dept = row["학과(부)"]?.trim();
      if (!college || !dept) continue;

      let entry = collegeMap.get(college);
      if (!entry) {
        entry = { depts: new Set<string>(), count: 0 };
        collegeMap.set(college, entry);
      }
      entry.count += 1;
      entry.depts.add(dept);
    }

    if (data.length < 1000) {
      break;
    }
  }

  const allMenus: CollegeMenu[] = Array.from(collegeMap.entries()).map(
    ([college, { depts, count }]) => ({
      college,
      departments: Array.from(depts),
      count,
    })
  );

  const generalMenus = allMenus.filter((m) => m.college === "교양");
  const otherMenus = allMenus.filter((m) => m.college !== "교양");

  return {
    colleges: [...generalMenus, ...otherMenus],
    totalCount,
  };
}

async function SidebarWithData() {
  const { colleges, totalCount } = await getCollegeMenus();
  return <AppSidebar colleges={colleges} totalCount={totalCount} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {

  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`}>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body
        className="min-h-full flex flex-col"
        style={{
          fontFamily:
            '"Pretendard Variable", Pretendard, var(--font-noto), "Noto Sans KR", system-ui, sans-serif',
        }}
      >
        <TooltipProvider>
          <SidebarProvider>
            <Suspense fallback={null}>
              <SidebarWithData />
            </Suspense>
            <main className="flex-1 flex flex-col min-w-0">
              <div className="flex items-center p-2 md:hidden">
                <SidebarTrigger />
              </div>
              {children}
              <footer className="border-t border-slate-200 bg-white px-6 py-5 text-xs text-slate-500">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
                  <p className="font-medium text-slate-600">
                    Copyright incheon university course dashboard by jihyeong Lee
                  </p>
                  <div className="flex items-center gap-4">
                    <a
                      href="https://www.inu.ac.kr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-blue-600"
                    >
                      인천대학교 홈페이지
                    </a>
                    <span className="text-slate-300">|</span>
                    <a
                      href="https://portal.inu.ac.kr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-blue-600"
                    >
                      INU 포털
                    </a>
                  </div>
                </div>
              </footer>
            </main>
          </SidebarProvider>
          <Suspense fallback={null}>
            <ChatWidget />
          </Suspense>
        </TooltipProvider>
      </body>
    </html>
  );
}
