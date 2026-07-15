import { NotificationType, ProjectRole } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

async function notifyProjectMembers(
  projectId: string,
  data: {
    type: NotificationType;
    title: string;
    body: string;
    relatedEntityType?: string;
    relatedEntityId?: string;
    roles?: ProjectRole[];
  },
) {
  const roles = data.roles ?? [ProjectRole.owner, ProjectRole.member];
  const members = await prisma.projectMember.findMany({
    where: { projectId, role: { in: roles } },
  });

  if (members.length === 0) return;

  await prisma.notification.createMany({
    data: members.map((member) => ({
      userId: member.userId,
      projectId,
      type: data.type,
      title: data.title,
      body: data.body,
      relatedEntityType: data.relatedEntityType,
      relatedEntityId: data.relatedEntityId,
    })),
  });
}

export async function createBudgetOverrunNotifications(
  projectId: string,
  categories: Array<{ id: string; name: string; usagePercent: number }>,
) {
  for (const category of categories) {
    const existing = await prisma.notification.findFirst({
      where: {
        projectId,
        type: NotificationType.budget_overrun,
        relatedEntityId: category.id,
        readAt: null,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    });
    if (existing) continue;

    await notifyProjectMembers(projectId, {
      type: NotificationType.budget_overrun,
      title: "预算预警",
      body: `${category.name} 已使用 ${category.usagePercent.toFixed(0)}%，接近上限`,
      relatedEntityType: "BudgetCategory",
      relatedEntityId: category.id,
    });
  }
}

export async function createProcurementReminderNotifications(projectId: string) {
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + 5);

  const items = await prisma.procurementItem.findMany({
    where: {
      projectId,
      status: "pending",
      requiredByDate: { lte: threshold },
    },
  });

  for (const item of items) {
    const existing = await prisma.notification.findFirst({
      where: {
        projectId,
        type: NotificationType.procurement_reminder,
        relatedEntityId: item.id,
        readAt: null,
      },
    });
    if (existing) continue;

    await notifyProjectMembers(projectId, {
      type: NotificationType.procurement_reminder,
      title: "采购提醒",
      body: `${item.name} 尚未下单，请尽快采购`,
      relatedEntityType: "ProcurementItem",
      relatedEntityId: item.id,
    });
  }
}

export async function notifyInvitationAccepted(
  projectId: string,
  ownerId: string,
  inviteeEmail: string,
  role: string,
) {
  await prisma.notification.create({
    data: {
      userId: ownerId,
      projectId,
      type: NotificationType.invitation_accepted,
      title: "邀请已接受",
      body: `${inviteeEmail} 已加入项目，角色：${role}`,
    },
  });
}

export async function notifyInvitationRejected(
  projectId: string,
  ownerId: string,
  inviteeEmail: string,
) {
  await prisma.notification.create({
    data: {
      userId: ownerId,
      projectId,
      type: NotificationType.invitation_rejected,
      title: "邀请已拒绝",
      body: `${inviteeEmail} 拒绝了项目邀请`,
    },
  });
}

export async function createPhaseReminderNotifications(projectId: string) {
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + 5);

  const phases = await prisma.projectPhase.findMany({
    where: {
      projectId,
      status: "not_started",
      plannedStart: { lte: threshold, not: null },
    },
  });

  for (const phase of phases) {
    const existing = await prisma.notification.findFirst({
      where: {
        projectId,
        type: NotificationType.phase_reminder,
        relatedEntityId: phase.id,
        readAt: null,
      },
    });
    if (existing) continue;

    await notifyProjectMembers(projectId, {
      type: NotificationType.phase_reminder,
      title: "工序提醒",
      body: `${phase.name} 工序即将开始，请确认材料与人员`,
      relatedEntityType: "ProjectPhase",
      relatedEntityId: phase.id,
    });
  }
}

export async function createInspectionReminderNotifications(projectId: string) {
  const inspections = await prisma.inspection.findMany({
    where: {
      projectId,
      status: { in: ["pending", "in_progress"] },
    },
    include: { phase: true },
  });

  for (const inspection of inspections) {
    const existing = await prisma.notification.findFirst({
      where: {
        projectId,
        type: NotificationType.inspection_reminder,
        relatedEntityId: inspection.id,
        readAt: null,
      },
    });
    if (existing) continue;

    await notifyProjectMembers(projectId, {
      type: NotificationType.inspection_reminder,
      title: "验收提醒",
      body: `${inspection.title} 尚未完成，请及时验收`,
      relatedEntityType: "Inspection",
      relatedEntityId: inspection.id,
    });
  }
}

export async function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({
    where: { userId, readAt: null },
  });
}
