import { createClient } from "@/lib/supabase/server";

export interface CourseRow {
  순번: number;
  학기: string;
  "대학(원)": string;
  "학과(부)": string;
  학년: string;
  이수구분: string;
  이수영역: string;
  학수번호: string;
  교과목명: string;
  "교과목명(영문)": string;
  담당교수: string;
  소속: string;
  강의실: string;
  "시간표(교시)": string;
  "시간표(시간)": string;
  교시유형: string;
  학점: number;
  시수: number;
  이론: number;
  실습: number;
  정원: number;
  수강: number;
  "수강(남)": number;
  "수강(여)": number;
  재수강: number;
  수업구분: string;
  수업유형: string;
  집중이수제: string;
  성적평가: string;
  원어강의: string;
}

export interface ScheduleSlot {
  day: string;
  periods: number[];
}

function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

/**
 * 강의시간 문자열(예: "[15-119:월(4-5A)(5B-6)]", "[15-119:수(2B-3),목(2B-3)]")을
 * { day, periods } 배열로 변환한다. 형식이 비어 있거나 해석할 수 없으면 "미정"을 반환한다.
 */
export function parseSchedule(
  scheduleStr?: string | null
): ScheduleSlot[] | "미정" {
  if (!scheduleStr || !scheduleStr.trim()) {
    return "미정";
  }

  const dayMap = new Map<string, Set<number>>();
  const dayRegex = /([월화수목금토일])((?:\([^)]+\))+)/g;

  let match: RegExpExecArray | null;
  while ((match = dayRegex.exec(scheduleStr)) !== null) {
    const day = match[1];
    const parenBlock = match[2];

    let periods = dayMap.get(day);
    if (!periods) {
      periods = new Set<number>();
      dayMap.set(day, periods);
    }

    const tokenRegex = /\(([^)]+)\)/g;
    let tokenMatch: RegExpExecArray | null;
    while ((tokenMatch = tokenRegex.exec(parenBlock)) !== null) {
      const inner = tokenMatch[1].trim();
      const nums = inner.match(/\d+/g);
      if (!nums || nums.length === 0) continue;

      if (inner.includes("-") && nums.length >= 2) {
        const start = Number(nums[0]);
        const end = Number(nums[nums.length - 1]);
        if (Number.isFinite(start) && Number.isFinite(end) && start <= end) {
          for (let p = start; p <= end; p++) {
            periods.add(p);
          }
        }
      } else {
        for (const n of nums) {
          const parsed = Number(n);
          if (Number.isFinite(parsed)) {
            periods.add(parsed);
          }
        }
      }
    }
  }

  if (dayMap.size === 0) {
    return "미정";
  }

  const result: ScheduleSlot[] = [];
  for (const [day, periods] of dayMap.entries()) {
    if (periods.size > 0) {
      result.push({
        day,
        periods: Array.from(periods).sort((a, b) => a - b),
      });
    }
  }

  return result.length > 0 ? result : "미정";
}

export interface GetCoursesParams {
  college?: string;
  dept?: string;
}

export async function getCourses({
  college,
  dept,
}: GetCoursesParams = {}): Promise<CourseRow[]> {
  const supabase = await createClient();
  const rows: CourseRow[] = [];

  for (let from = 0; from < 10000; from += 1000) {
    const { data, error } = await supabase
      .from("course")
      .select("*")
      .order("순번", { ascending: true })
      .range(from, from + 999);

    if (error || !data) {
      break;
    }

    for (const item of data) {
      const rowCollege = item["대학(원)"]?.trim();
      const rowDept = item["학과(부)"]?.trim();
      if (college && rowCollege !== college) continue;
      if (dept && rowDept !== dept) continue;

      rows.push({
        ...item,
        순번: toNumber(item["순번"]),
        학점: toNumber(item["학점"]),
        시수: toNumber(item["시수"]),
        이론: toNumber(item["이론"]),
        실습: toNumber(item["실습"]),
        정원: toNumber(item["정원"]),
        수강: toNumber(item["수강"]),
        "수강(남)": toNumber(item["수강(남)"]),
        "수강(여)": toNumber(item["수강(여)"]),
        재수강: toNumber(item["재수강"]),
      } as CourseRow);
    }

    if (data.length < 1000) {
      break;
    }
  }

  return rows;
}

export interface DashboardKpis {
  totalCourses: number;
  totalEnrolled: number;
  totalCapacity: number;
  avgFillRate: number;
  foreignCourses: number;
  foreignRate: number;
}

export function getKpis(courses: CourseRow[]): DashboardKpis {
  const totalCourses = courses.length;
  let totalEnrolled = 0;
  let totalCapacity = 0;
  let foreignCourses = 0;

  for (const course of courses) {
    totalEnrolled += course.수강;
    totalCapacity += course.정원;
    const isForeign = course.원어강의?.trim().toUpperCase();
    if (isForeign && isForeign !== "N") {
      foreignCourses += 1;
    }
  }

  const avgFillRate =
    totalCapacity > 0 ? (totalEnrolled / totalCapacity) * 100 : 0;
  const foreignRate =
    totalCourses > 0 ? (foreignCourses / totalCourses) * 100 : 0;

  return {
    totalCourses,
    totalEnrolled,
    totalCapacity,
    avgFillRate,
    foreignCourses,
    foreignRate,
  };
}

export interface CategoryStat {
  category: string;
  count: number;
  ratio: number;
  avgEnrolled: number;
}

export function getCategoryStats(courses: CourseRow[]): CategoryStat[] {
  const totalCourses = courses.length;
  if (totalCourses === 0) return [];

  const map = new Map<string, { count: number; totalEnrolled: number }>();

  for (const course of courses) {
    const category = course.이수구분?.trim() || "미지정";
    const entry = map.get(category) ?? { count: 0, totalEnrolled: 0 };
    entry.count += 1;
    entry.totalEnrolled += course.수강;
    map.set(category, entry);
  }

  return Array.from(map.entries())
    .map(([category, { count, totalEnrolled }]) => ({
      category,
      count,
      ratio: Number(((count / totalCourses) * 100).toFixed(1)),
      avgEnrolled: Number((totalEnrolled / count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

export interface MethodStat {
  method: string;
  count: number;
  ratio: number;
}

export function getMethodStats(courses: CourseRow[]): MethodStat[] {
  const totalCourses = courses.length;
  if (totalCourses === 0) return [];

  const map = new Map<string, number>();
  for (const course of courses) {
    const method = course.수업유형?.trim() || "미정";
    map.set(method, (map.get(method) ?? 0) + 1);
  }

  return Array.from(map.entries())
    .map(([method, count]) => ({
      method,
      count,
      ratio: Number(((count / totalCourses) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

export interface CreditStat {
  creditLabel: string;
  creditValue: number;
  count: number;
  ratio: number;
}

export function getCreditStats(courses: CourseRow[]): CreditStat[] {
  const totalCourses = courses.length;
  if (totalCourses === 0) return [];

  const map = new Map<number, number>();
  for (const course of courses) {
    const credit = course.학점 > 0 ? course.학점 : -1;
    map.set(credit, (map.get(credit) ?? 0) + 1);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (a === -1) return 1;
      if (b === -1) return -1;
      return a - b;
    })
    .map(([creditValue, count]) => ({
      creditLabel: creditValue === -1 ? "미정" : `${creditValue}학점`,
      creditValue,
      count,
      ratio: Number(((count / totalCourses) * 100).toFixed(1)),
    }));
}

export interface ProfessorStat {
  professor: string;
  count: number;
  totalEnrolled: number;
}

export function getTopProfessors(
  courses: CourseRow[],
  limit = 8
): ProfessorStat[] {
  const map = new Map<string, { count: number; totalEnrolled: number }>();

  for (const course of courses) {
    const raw = course.담당교수?.trim();
    if (!raw || raw === "미정") continue;

    const names = raw
      .split(/[,/]/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0 && n !== "미정");

    for (const name of names) {
      const entry = map.get(name) ?? { count: 0, totalEnrolled: 0 };
      entry.count += 1;
      entry.totalEnrolled += course.수강;
      map.set(name, entry);
    }
  }

  return Array.from(map.entries())
    .map(([professor, { count, totalEnrolled }]) => ({
      professor,
      count,
      totalEnrolled,
    }))
    .sort((a, b) => b.count - a.count || b.totalEnrolled - a.totalEnrolled)
    .slice(0, limit);
}

export interface DayStat {
  day: string;
  dayLabel: string;
  count: number;
}

const DAY_ORDER = ["월", "화", "수", "목", "금", "토"] as const;

export function getDayStats(courses: CourseRow[]): DayStat[] {
  if (courses.length === 0) return [];

  const counts = new Map<string, number>();
  for (const d of DAY_ORDER) counts.set(d, 0);

  for (const course of courses) {
    const parsed = parseSchedule(course["시간표(교시)"]);
    if (parsed === "미정") continue;

    const uniqueDays = new Set(parsed.map((s) => s.day));
    for (const day of uniqueDays) {
      if (counts.has(day)) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }
  }

  return DAY_ORDER.filter((day) => day !== "토" || (counts.get("토") ?? 0) > 0).map(
    (day) => ({
      day,
      dayLabel: `${day}요일`,
      count: counts.get(day) ?? 0,
    })
  );
}

export interface PeriodStat {
  period: number;
  label: string;
  timeLabel: string;
  count: number;
}

export interface PeriodStatsResult {
  slots: PeriodStat[];
  undecidedCount: number;
}

export function getPeriodStats(courses: CourseRow[]): PeriodStatsResult {
  if (courses.length === 0) {
    return { slots: [], undecidedCount: 0 };
  }

  const counts = new Map<number, number>();
  for (let p = 1; p <= 12; p++) counts.set(p, 0);
  let undecidedCount = 0;

  for (const course of courses) {
    const parsed = parseSchedule(course["시간표(교시)"]);
    if (parsed === "미정") {
      undecidedCount += 1;
      continue;
    }

    const uniquePeriods = new Set<number>();
    for (const slot of parsed) {
      for (const p of slot.periods) {
        if (p >= 1 && p <= 12) uniquePeriods.add(p);
      }
    }

    if (uniquePeriods.size === 0) {
      undecidedCount += 1;
      continue;
    }

    for (const p of uniquePeriods) {
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
  }

  const slots: PeriodStat[] = [];
  for (let p = 1; p <= 12; p++) {
    slots.push({
      period: p,
      label: `${p}교시`,
      timeLabel: `${String(8 + p).padStart(2, "0")}:00`,
      count: counts.get(p) ?? 0,
    });
  }

  return { slots, undecidedCount };
}

export interface GroupSummaryRow {
  name: string;
  deptCount: number;
  courseCount: number;
  totalEnrolled: number;
  totalCapacity: number;
  avgEnrolled: number;
  avgFillRate: number;
  foreignCount: number;
  foreignRate: number;
  shareRatio: number;
}

export interface GroupSummariesResult {
  rows: GroupSummaryRow[];
  total: GroupSummaryRow;
}

export function getGroupSummaries(
  courses: CourseRow[],
  groupBy: "college" | "dept" | "category"
): GroupSummariesResult {
  const map = new Map<
    string,
    {
      depts: Set<string>;
      courseCount: number;
      totalEnrolled: number;
      totalCapacity: number;
      foreignCount: number;
    }
  >();

  let grandEnrolled = 0;
  let grandCapacity = 0;
  let grandForeign = 0;
  const grandDepts = new Set<string>();

  for (const course of courses) {
    const key =
      groupBy === "college"
        ? course["대학(원)"]?.trim() || "미정"
        : groupBy === "dept"
          ? course["학과(부)"]?.trim() || "미정"
          : course.이수구분?.trim() || "미정";
    const deptName = course["학과(부)"]?.trim() || "미정";
    grandDepts.add(deptName);

    const entry = map.get(key) ?? {
      depts: new Set<string>(),
      courseCount: 0,
      totalEnrolled: 0,
      totalCapacity: 0,
      foreignCount: 0,
    };

    entry.depts.add(deptName);
    entry.courseCount += 1;
    entry.totalEnrolled += course.수강;
    entry.totalCapacity += course.정원;
    const isForeign = course.원어강의?.trim().toUpperCase();
    if (isForeign && isForeign !== "N") {
      entry.foreignCount += 1;
      grandForeign += 1;
    }

    grandEnrolled += course.수강;
    grandCapacity += course.정원;
    map.set(key, entry);
  }

  const grandCourses = courses.length;
  let rows: GroupSummaryRow[] = Array.from(map.entries()).map(
    ([name, entry]) => ({
      name,
      deptCount: entry.depts.size,
      courseCount: entry.courseCount,
      totalEnrolled: entry.totalEnrolled,
      totalCapacity: entry.totalCapacity,
      avgEnrolled:
        entry.courseCount > 0
          ? Number((entry.totalEnrolled / entry.courseCount).toFixed(1))
          : 0,
      avgFillRate:
        entry.totalCapacity > 0
          ? Number(((entry.totalEnrolled / entry.totalCapacity) * 100).toFixed(1))
          : 0,
      foreignCount: entry.foreignCount,
      foreignRate:
        entry.courseCount > 0
          ? Number(((entry.foreignCount / entry.courseCount) * 100).toFixed(1))
          : 0,
      shareRatio:
        grandCourses > 0
          ? Number(((entry.courseCount / grandCourses) * 100).toFixed(1))
          : 0,
    })
  );

  if (groupBy === "college") {
    const general = rows.filter((r) => r.name === "교양");
    const others = rows.filter((r) => r.name !== "교양");
    rows = [...general, ...others];
  }

  const total: GroupSummaryRow = {
    name: "합계",
    deptCount: grandDepts.size,
    courseCount: grandCourses,
    totalEnrolled: grandEnrolled,
    totalCapacity: grandCapacity,
    avgEnrolled:
      grandCourses > 0 ? Number((grandEnrolled / grandCourses).toFixed(1)) : 0,
    avgFillRate:
      grandCapacity > 0
        ? Number(((grandEnrolled / grandCapacity) * 100).toFixed(1))
        : 0,
    foreignCount: grandForeign,
    foreignRate:
      grandCourses > 0 ? Number(((grandForeign / grandCourses) * 100).toFixed(1)) : 0,
    shareRatio: grandCourses > 0 ? 100 : 0,
  };

  return { rows, total };
}

export const OVER_THRESHOLD = 100;
export const LOW_THRESHOLD = 30;

export interface RiskCourseItem {
  id: number;
  title: string;
  dept: string;
  professor: string;
  schedule: string;
  category: string;
  enrolled: number;
  capacity: number;
  fillRate: number;
}

export interface RiskCoursesResult {
  overCourses: RiskCourseItem[];
  lowCourses: RiskCourseItem[];
  noCapacityCount: number;
}

export function getRiskCourses(courses: CourseRow[]): RiskCoursesResult {
  const overCourses: RiskCourseItem[] = [];
  const lowCourses: RiskCourseItem[] = [];
  let noCapacityCount = 0;

  for (const c of courses) {
    if (!c.정원 || c.정원 <= 0) {
      noCapacityCount += 1;
      continue;
    }

    const fillRate = Number(((c.수강 / c.정원) * 100).toFixed(1));
    const item: RiskCourseItem = {
      id: c.순번,
      title: c.교과목명,
      dept: c["학과(부)"] || "미정",
      professor: c.담당교수 || "미정",
      schedule: c["시간표(교시)"] || "미정",
      category: c.이수구분 || "미정",
      enrolled: c.수강,
      capacity: c.정원,
      fillRate,
    };

    if (fillRate >= OVER_THRESHOLD) {
      overCourses.push(item);
    } else if (fillRate < LOW_THRESHOLD) {
      lowCourses.push(item);
    }
  }

  overCourses.sort((a, b) => b.fillRate - a.fillRate);
  lowCourses.sort((a, b) => a.fillRate - b.fillRate);

  return { overCourses, lowCourses, noCapacityCount };
}
