import { ProjectRole } from "@/generated/prisma/client";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { getActiveProjectId } from "@/lib/active-project";
import { BUDGET_TEMPLATE } from "@/lib/templates/budget-template";
import { PROCUREMENT_TEMPLATE } from "@/lib/templates/procurement-template";
import { ensureProjectPhases } from "@/lib/phase-service";

export type AccessLevel = "read" | "write" | "admin";

const ROLE_ACCESS: Record<ProjectRole, AccessLevel> = {
  owner: "admin",
  member: "write",
  viewer: "read",
};

export async function listUserProjects(userId: string) {
  return prisma.projectMember.findMany({
    where: { userId },
    include: { project: true },
    orderBy: { createdAt: "asc" },
  });
}

export const getUserProjectMembership = cache(async (userId: string) => {
  const projectId = await getActiveProjectId(userId);
  if (!projectId) {
    return null;
  }

  return prisma.projectMember.findUnique({
    where: {
      userId_projectId: { userId, projectId },
    },
    include: { project: true },
  });
});

export const requireProjectAccess = cache(async (
  userId: string,
  required: AccessLevel = "read",
) => {
  const membership = await getUserProjectMembership(userId);
  if (!membership) {
    return null;
  }

  const level = ROLE_ACCESS[membership.role];
  const allowed =
    required === "read" ||
    (required === "write" && (level === "write" || level === "admin")) ||
    (required === "admin" && level === "admin");

  if (!allowed) {
    return null;
  }

  return membership;
});

export async function createProject(
  userId: string,
  name: string,
  description?: string,
) {
  const project = await prisma.project.create({
    data: {
      name,
      description: description ?? "全拆二手自装",
      members: {
        create: {
          userId,
          role: ProjectRole.owner,
        },
      },
    },
  });

  await applyBudgetTemplate(project.id);
  await applyProcurementTemplate(project.id);
  await ensureProjectPhases(project.id);

  return project;
}

export async function ensureDefaultProject(userId: string) {
  const existing = await getUserProjectMembership(userId);
  if (existing) {
    return existing.project;
  }

  const anyMembership = await prisma.projectMember.findFirst({
    where: { userId },
    include: { project: true },
  });
  if (anyMembership) {
    return anyMembership.project;
  }

  return createProject(userId, "我的装修项目");
}

export async function applyBudgetTemplate(projectId: string) {
  const existing = await prisma.budgetCategory.count({ where: { projectId } });
  if (existing > 0) {
    return;
  }

  await prisma.budgetCategory.createMany({
    data: BUDGET_TEMPLATE.map((item) => ({
      projectId,
      name: item.name,
      estimatedAmount: item.estimatedAmount,
      minPrice: item.minPrice,
      maxPrice: item.maxPrice,
      sortOrder: item.sortOrder,
    })),
  });
}

export async function applyProcurementTemplate(projectId: string) {
  const categories = await prisma.budgetCategory.findMany({
    where: { projectId },
  });
  const categoryMap = new Map(categories.map((c) => [c.name, c.id]));

  const existing = await prisma.procurementItem.count({ where: { projectId } });
  if (existing > 0) {
    return;
  }

  await prisma.procurementItem.createMany({
    data: PROCUREMENT_TEMPLATE.map((item) => ({
      projectId,
      name: item.name,
      phase: item.phase,
      unit: item.unit,
      quantity: item.quantity,
      estimatedUnitPrice: item.estimatedUnitPrice,
      budgetCategoryId:
        categoryMap.get(item.budgetCategoryName) ?? categories[0]?.id ?? "",
    })).filter((item) => item.budgetCategoryId),
  });
}

export function canWrite(role: ProjectRole) {
  return role === ProjectRole.owner || role === ProjectRole.member;
}

export function canAdmin(role: ProjectRole) {
  return role === ProjectRole.owner;
}
