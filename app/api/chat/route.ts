import { google } from "@ai-sdk/google";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

import { ANALYSIS_MODEL, CHAT_SYSTEM_PROMPT } from "@/lib/ai";
import { getCourses, parseSchedule } from "@/lib/dashboard";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return Response.json(
        {
          error:
            "GOOGLE_GENERATIVE_AI_API_KEY 환경변수가 설정되어 있지 않습니다.",
        },
        { status: 500 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      messages?: UIMessage[];
      college?: string;
      dept?: string;
    };

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const recentMessages = rawMessages.slice(-10);
    const scopeCollege = body.college?.trim() || undefined;
    const scopeDept = body.dept?.trim() || undefined;

    const modelMessages = await convertToModelMessages(recentMessages);

    const scopeNote =
      scopeCollege && scopeDept
        ? `\n\n현재 사용자가 보고 있는 기본 범위: 대학="${scopeCollege}", 학과="${scopeDept}" (사용자가 다른 대학/학과를 명시하지 않으면 이 범위를 우선 사용하세요).`
        : scopeCollege
          ? `\n\n현재 사용자가 보고 있는 기본 범위: 대학="${scopeCollege}" (사용자가 다른 대학을 명시하지 않으면 이 범위를 우선 사용하세요).`
          : "";

    const result = streamText({
      model: google(ANALYSIS_MODEL),
      system: CHAT_SYSTEM_PROMPT + scopeNote,
      messages: modelMessages,
      stopWhen: stepCountIs(5),
      tools: {
        getCategoryList: tool({
          description:
            "실제 DB에 존재하는 이수구분, 수업방법, 대학, 학과 값 목록을 조회합니다.",
          inputSchema: z.object({}),
          execute: async () => {
            const courses = await getCourses();
            const categories = new Set<string>();
            const methods = new Set<string>();
            const colleges = new Set<string>();
            const depts = new Set<string>();

            for (const c of courses) {
              if (c.이수구분?.trim()) categories.add(c.이수구분.trim());
              if (c.수업유형?.trim()) methods.add(c.수업유형.trim());
              if (c["대학(원)"]?.trim()) colleges.add(c["대학(원)"].trim());
              if (c["학과(부)"]?.trim()) depts.add(c["학과(부)"].trim());
            }

            return {
              이수구분: Array.from(categories),
              수업방법: Array.from(methods),
              대학: Array.from(colleges),
              학과: Array.from(depts),
            };
          },
        }),
        searchCourses: tool({
          description:
            "조건에 맞는 개설 강좌를 검색해 최대 10건까지 반환합니다.",
          inputSchema: z.object({
            keyword: z
              .string()
              .optional()
              .describe("교과목명 또는 담당교수명 검색어"),
            college: z.string().optional().describe("대학(원) 이름"),
            dept: z.string().optional().describe("학과(부) 이름"),
            category: z
              .string()
              .optional()
              .describe("이수구분 (예: 기초교양, 핵심교양, 전공선택 등)"),
            credits: z.number().optional().describe("학점 (예: 3)"),
            days: z
              .array(z.string())
              .optional()
              .describe('요일 배열 (예: ["화"], ["월", "수"])'),
            periodFrom: z
              .number()
              .optional()
              .describe("시작 교시 (예: 오후는 5 이상)"),
            periodTo: z.number().optional().describe("종료 교시"),
            method: z.string().optional().describe("수업방법 (수업유형)"),
            foreignLanguage: z
              .boolean()
              .optional()
              .describe("원어강의 여부 (true면 원어강의만)"),
            excludeFull: z
              .boolean()
              .optional()
              .describe("true면 정원이 찬(수강 >= 정원) 강좌 제외"),
          }),
          execute: async (args) => {
            const targetCollege = args.college?.trim() || scopeCollege;
            const targetDept = args.dept?.trim() || scopeDept;

            const courses = await getCourses({
              college: targetCollege,
              dept: targetDept,
            });

            const kw = args.keyword?.trim().toLowerCase();
            const cat = args.category?.trim();
            const method = args.method?.trim();

            const filtered = courses.filter((c) => {
              if (kw) {
                const title = c.교과목명?.toLowerCase() ?? "";
                const prof = c.담당교수?.toLowerCase() ?? "";
                if (!title.includes(kw) && !prof.includes(kw)) return false;
              }
              if (cat && !c.이수구분?.includes(cat)) return false;
              if (args.credits !== undefined && c.학점 !== args.credits) {
                return false;
              }
              if (method && !c.수업유형?.includes(method)) return false;
              if (args.foreignLanguage !== undefined) {
                const isForeign =
                  Boolean(c.원어강의?.trim()) &&
                  c.원어강의.trim().toUpperCase() !== "N";
                if (args.foreignLanguage !== isForeign) return false;
              }
              if (args.excludeFull && c.정원 > 0 && c.수강 >= c.정원) {
                return false;
              }

              if (
                (args.days && args.days.length > 0) ||
                args.periodFrom !== undefined ||
                args.periodTo !== undefined
              ) {
                const parsed = parseSchedule(c["시간표(교시)"]);
                if (parsed === "미정") return false;

                const matchingSlots = parsed.filter((slot) => {
                  if (
                    args.days &&
                    args.days.length > 0 &&
                    !args.days.includes(slot.day)
                  ) {
                    return false;
                  }
                  if (
                    args.periodFrom !== undefined ||
                    args.periodTo !== undefined
                  ) {
                    const from = args.periodFrom ?? 1;
                    const to = args.periodTo ?? 12;
                    return slot.periods.some((p) => p >= from && p <= to);
                  }
                  return true;
                });

                if (matchingSlots.length === 0) return false;
              }

              return true;
            });

            return filtered.slice(0, 10).map((c) => ({
              "교과목번호-분반": c.학수번호 || "-",
              교과목명: c.교과목명,
              학과: c["학과(부)"] || "-",
              이수구분: c.이수구분 || "미정",
              학점: c.학점,
              담당교수: c.담당교수 || "미정",
              "요일/시간": c["시간표(교시)"] || "미정",
              수업방법: c.수업유형 || "미정",
              원어:
                c.원어강의 && c.원어강의.trim().toUpperCase() !== "N"
                  ? "Y"
                  : "N",
              "수강인원/정원": `${c.수강}/${c.정원}`,
              수강률:
                c.정원 > 0
                  ? `${((c.수강 / c.정원) * 100).toFixed(1)}%`
                  : "0.0%",
            }));
          },
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    console.error("Chat API error:", err);
    return Response.json(
      {
        error:
          "AI 강의 추천 응답을 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      },
      { status: 500 }
    );
  }
}
