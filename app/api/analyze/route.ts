import { google } from "@ai-sdk/google";
import { streamText } from "ai";

import { ANALYSIS_MODEL, ANALYSIS_SYSTEM_PROMPT } from "@/lib/ai";
import {
  getCategoryStats,
  getCourses,
  getCreditStats,
  getDayStats,
  getGroupSummaries,
  getKpis,
  getMethodStats,
  getPeriodStats,
  getTopProfessors,
} from "@/lib/dashboard";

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
      college?: string;
      dept?: string;
    };

    const college = body.college?.trim() || undefined;
    const dept = body.dept?.trim() || undefined;

    const courses = await getCourses({ college, dept });

    if (courses.length === 0) {
      return Response.json(
        { error: "분석할 강좌 데이터가 없습니다" },
        { status: 400 }
      );
    }

    const scopeName =
      college && dept
        ? `${college} > ${dept}`
        : college
          ? college
          : "전체 개설 강좌";

    const kpis = getKpis(courses);
    const categoryStats = getCategoryStats(courses);
    const methodStats = getMethodStats(courses);
    const creditStats = getCreditStats(courses);
    const topProfessors = getTopProfessors(courses, 8);
    const dayStats = getDayStats(courses);
    const periodStats = getPeriodStats(courses);

    const subUnitSummary =
      college && dept
        ? categoryStats
        : getGroupSummaries(courses, college ? "dept" : "college");

    const coursesWithRate = courses
      .filter((c) => c.정원 > 0)
      .map((c) => ({
        교과목명: c.교과목명,
        수강인원: c.수강,
        정원: c.정원,
        수강률: Number(((c.수강 / c.정원) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.수강률 - a.수강률);

    const topDemandCourses = coursesWithRate.slice(0, 10);
    const lowDemandCourses = [...coursesWithRate]
      .sort((a, b) => a.수강률 - b.수강률)
      .slice(0, 10);

    const now = new Date().toLocaleString("ko-KR", {
      timeZone: "Asia/Seoul",
    });

    const payload = {
      범위명: scopeName,
      분석일시: now,
      분석모델: ANALYSIS_MODEL,
      KPI: kpis,
      이수구분별통계: categoryStats,
      수업방법분포: methodStats,
      학점구성: creditStats,
      교수별강좌수TOP8: topProfessors,
      요일별강좌수: dayStats,
      시간별강좌수: periodStats,
      하위단위요약: subUnitSummary,
      수강률상위10강좌: topDemandCourses,
      수강률하위10강좌: lowDemandCourses,
    };

    const result = streamText({
      model: google(ANALYSIS_MODEL),
      system: ANALYSIS_SYSTEM_PROMPT,
      prompt: `다음 JSON 집계 데이터를 바탕으로 보고서를 작성하세요:\n\n${JSON.stringify(payload)}`,
    });

    return result.toTextStreamResponse();
  } catch (err) {
    console.error("AI analysis error:", err);
    return Response.json(
      {
        error:
          "AI 강의 분석을 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      },
      { status: 500 }
    );
  }
}
