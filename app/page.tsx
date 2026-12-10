import Link from "next/link";
import { Suspense } from "react";

import { AiAnalysisPanel } from "@/components/ai-analysis/ai-analysis-panel";
import { ChatOpenButton } from "@/components/ai-chat/chat-open-button";
import { CategoryCharts } from "@/components/dashboard/category-charts";
import { CourseDetailTable } from "@/components/dashboard/course-detail-table";
import { DetailCharts } from "@/components/dashboard/detail-charts";
import { DistributionCharts } from "@/components/dashboard/distribution-charts";
import { HeroBanner } from "@/components/dashboard/hero-banner";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { RiskCourses } from "@/components/dashboard/risk-courses";
import { SearchParamsSuspense } from "@/components/dashboard/search-params-suspense";
import { SummaryTable } from "@/components/dashboard/summary-table";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  getCategoryStats,
  getCourses,
  getCreditStats,
  getDayStats,
  getGroupSummaries,
  getKpis,
  getMethodStats,
  getPeriodStats,
  getRiskCourses,
  getTopProfessors,
} from "@/lib/dashboard";

interface DashboardPageProps {
  searchParams: Promise<{
    college?: string;
    dept?: string;
  }>;
}

async function DashboardContent({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const college = params.college?.trim() || undefined;
  const dept = params.dept?.trim() || undefined;

  const courses = await getCourses({ college, dept });
  const kpis = getKpis(courses);
  const categoryStats = getCategoryStats(courses);
  const methodStats = getMethodStats(courses);
  const creditStats = getCreditStats(courses);
  const topProfessors = getTopProfessors(courses, 8);
  const dayStats = getDayStats(courses);
  const periodStats = getPeriodStats(courses);
  const riskCourses = getRiskCourses(courses);
  const summary = getGroupSummaries(
    courses,
    dept ? "category" : college ? "dept" : "college"
  );

  return (
    <div className="min-h-full flex-1 bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="text-slate-600 hover:bg-slate-200/60 hover:text-slate-900" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  {college ? (
                    <BreadcrumbLink render={<Link href="/" />}>
                      전체
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="font-semibold text-slate-900">
                      전체
                    </BreadcrumbPage>
                  )}
                </BreadcrumbItem>

                {college && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {dept ? (
                        <BreadcrumbLink
                          render={
                            <Link
                              href={`/?college=${encodeURIComponent(college)}`}
                            />
                          }
                        >
                          {college}
                        </BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage className="font-semibold text-slate-900">
                          {college}
                        </BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                  </>
                )}

                {college && dept && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage className="font-semibold text-slate-900">
                        {dept}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ChatOpenButton />
            <AiAnalysisPanel college={college} dept={dept} />
          </div>
        </div>

        <HeroBanner scopeName={dept || college || "전체"} />

        <KpiCards kpis={kpis} />
        <CategoryCharts data={categoryStats} />
        <DistributionCharts
          methodData={methodStats}
          creditData={creditStats}
          totalCourses={kpis.totalCourses}
        />
        <DetailCharts
          professors={topProfessors}
          days={dayStats}
          periodStats={periodStats}
        />
        <RiskCourses data={riskCourses} />
        <SummaryTable
          summary={summary}
          selectedCollege={college}
          selectedDept={dept}
        />
        <CourseDetailTable courses={courses} />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-full flex-1 bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-3">
          <div className="skeleton-shimmer h-4 w-44 rounded-md" />
          <div className="skeleton-shimmer h-8 w-64 rounded-lg" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="skeleton-shimmer h-4 w-20 rounded" />
              <div className="skeleton-shimmer mt-3 h-7 w-28 rounded" />
              <div className="skeleton-shimmer mt-2 h-3 w-24 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="skeleton-shimmer h-5 w-40 rounded" />
              <div className="skeleton-shimmer mt-4 h-64 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage({ searchParams }: DashboardPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SearchParamsSuspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </SearchParamsSuspense>
    </Suspense>
  );
}
