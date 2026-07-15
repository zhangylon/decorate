import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const pageContent = `import Link from "next/link";
import { after } from "next/server";
import { CategoryProgressList, KpiCards } from "@/components/dashboard-cards";
import { DashboardShortcuts } from "@/components/dashboard-shortcuts";
import { getBudgetSummary } from "@/lib/budget-service";
import { getSession } from "@/lib/cached-auth";
import {
  createInspectionReminderNotifications,
  createPhaseReminderNotifications,
  createProcurementReminderNotifications,
} from "@/lib/notification-service";
import { requireProjectAccess } from "@/lib/project-access";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) {
    return (
      <div className="py-12 text-center text-slate-600">
        <p>暂无项目，请先创建或加入项目。</p>
        <Link
          href="/app/settings"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-4 cursor-pointer",
          )}
        >
          前往设置
        </Link>
      </div>
    );
  }

  const projectId = membership.projectId;

  after(async () => {
    await Promise.all([
      createProcurementReminderNotifications(projectId),
      createPhaseReminderNotifications(projectId),
      createInspectionReminderNotifications(projectId),
    ]);
  });

  const [
    summary,
    pendingProcurement,
    pendingInspections,
    openIssues,
    unscheduledPhases,
    drawingCount,
  ] = await Promise.all([
    getBudgetSummary(projectId),
    prisma.procurementItem.count({
      where: { projectId, status: "pending" },
    }),
    prisma.inspection.count({
      where: {
        projectId,
        status: { in: ["pending", "in_progress"] },
      },
    }),
    prisma.issue.count({
      where: { projectId, status: "open" },
    }),
    prisma.projectPhase.count({
      where: { projectId, plannedStart: null },
    }),
    prisma.drawing.count({ where: { projectId } }),
  ]);

  const alerts = summary.categories.filter(
    (c) => c.estimated > 0 && c.usagePercent >= 90,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {membership.project.name}
          </h2>
          <p className="text-slate-600">装修项目总览</p>
        </div>
        <Link
          href="/app/expenses/new"
          className={cn(
            buttonVariants(),
            "cursor-pointer bg-orange-500 hover:bg-orange-600",
          )}
        >
          记一笔
        </Link>
      </div>

      {(alerts.length > 0 || summary.totalRemaining < 0) && (
        <Card className="border-amber-300 bg-amber-50">
          <CardHeader>
            <CardTitle className="text-base text-amber-800">预警摘要</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-amber-900">
            {alerts.map((item) => (
              <p key={item.id}>
                {item.name} 已使用 {item.usagePercent.toFixed(0)}%
              </p>
            ))}
            {summary.totalRemaining < 0 && (
              <p>
                整体预算已超支 {Math.abs(summary.totalRemaining).toFixed(0)} 元
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <DashboardShortcuts
        pendingProcurement={pendingProcurement}
        pendingInspections={pendingInspections}
        openIssues={openIssues}
        unscheduledPhases={unscheduledPhases}
        drawingCount={drawingCount}
      />

      <KpiCards
        totalEstimated={summary.totalEstimated}
        totalSpent={summary.totalSpent}
        totalCommitted={summary.totalCommitted}
        totalRemaining={summary.totalRemaining}
      />

      <CategoryProgressList categories={summary.categories} />
    </div>
  );
}
`;

fs.writeFileSync(path.join(root, "src/app/app/page.tsx"), pageContent, "utf8");
console.log("written page.tsx");
console.log("verify:", pageContent.includes("装修项目总览"), pageContent.includes("记一笔"));
