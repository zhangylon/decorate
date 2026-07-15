import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getBudgetSummary } from "@/lib/budget-service";
import { createProcurementReminderNotifications } from "@/lib/notification-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  await createProcurementReminderNotifications(membership.projectId);

  const summary = await getBudgetSummary(membership.projectId);

  const pendingProcurement = await prisma.procurementItem.count({
    where: {
      projectId: membership.projectId,
      status: "pending",
      requiredByDate: { lte: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) },
    },
  });

  const overrunCount = summary.categories.filter(
    (c) => c.estimated > 0 && c.usagePercent >= 90,
  ).length;

  return NextResponse.json({
    project: membership.project,
    role: membership.role,
    summary,
    alerts: {
      pendingProcurement,
      overrunCount,
    },
  });
}
