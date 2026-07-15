import { prisma } from "@/lib/db";
import { createBudgetOverrunNotifications } from "@/lib/notification-service";
import { getProcurementCommittedAmount, toNumber } from "@/lib/budget-utils";

export type BudgetCategorySummary = {
  id: string;
  parentId: string | null;
  name: string;
  plan: string | null;
  notes: string | null;
  roomId: string | null;
  roomName: string | null;
  estimated: number;
  spent: number;
  committed: number;
  remaining: number;
  usagePercent: number;
  minPrice: number | null;
  maxPrice: number | null;
  sortOrder: number;
  hasChildren: boolean;
  children: BudgetCategorySummary[];
};

function buildNode(
  category: {
    id: string;
    parentId: string | null;
    name: string;
    plan: string | null;
    notes: string | null;
    roomId: string | null;
    room: { id: string; name: string } | null;
    estimatedAmount: { toString(): string } | number | string | null;
    minPrice: { toString(): string } | number | string | null;
    maxPrice: { toString(): string } | number | string | null;
    sortOrder: number;
  },
  spentByCategory: Map<string, number>,
  committedByCategory: Map<string, number>,
  children: BudgetCategorySummary[],
): BudgetCategorySummary {
  const hasChildren = children.length > 0;
  const ownEstimated = toNumber(category.estimatedAmount);
  const ownSpent = spentByCategory.get(category.id) ?? 0;
  const ownCommitted = committedByCategory.get(category.id) ?? 0;

  const estimated = hasChildren
    ? children.reduce((sum, child) => sum + child.estimated, 0)
    : ownEstimated;
  const spent = hasChildren
    ? children.reduce((sum, child) => sum + child.spent, 0) + ownSpent
    : ownSpent;
  const committed = hasChildren
    ? children.reduce((sum, child) => sum + child.committed, 0) + ownCommitted
    : ownCommitted;
  const used = spent + committed;
  const remaining = estimated - used;
  const usagePercent = estimated > 0 ? (used / estimated) * 100 : 0;

  return {
    id: category.id,
    parentId: category.parentId,
    name: category.name,
    plan: category.plan,
    notes: category.notes,
    roomId: hasChildren ? null : category.roomId,
    roomName: hasChildren ? null : (category.room?.name ?? null),
    estimated,
    spent,
    committed,
    remaining,
    usagePercent,
    minPrice: category.minPrice ? toNumber(category.minPrice) : null,
    maxPrice: category.maxPrice ? toNumber(category.maxPrice) : null,
    sortOrder: category.sortOrder,
    hasChildren,
    children,
  };
}

export async function getBudgetSummary(projectId: string) {
  const categories = await prisma.budgetCategory.findMany({
    where: { projectId },
    include: { room: { select: { id: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  const expenses = await prisma.expense.findMany({ where: { projectId } });
  const procurementItems = await prisma.procurementItem.findMany({
    where: { projectId },
  });

  const spentByCategory = new Map<string, number>();
  for (const expense of expenses) {
    const current = spentByCategory.get(expense.budgetCategoryId) ?? 0;
    spentByCategory.set(
      expense.budgetCategoryId,
      current + toNumber(expense.amount),
    );
  }

  const committedByCategory = new Map<string, number>();
  for (const item of procurementItems) {
    if (item.isPaid) continue;
    const amount = toNumber(item.estimatedUnitPrice) * toNumber(item.quantity);
    const current = committedByCategory.get(item.budgetCategoryId) ?? 0;
    committedByCategory.set(item.budgetCategoryId, current + amount);
  }

  const childrenByParent = new Map<string, typeof categories>();
  const roots: typeof categories = [];
  for (const category of categories) {
    if (category.parentId) {
      const list = childrenByParent.get(category.parentId) ?? [];
      list.push(category);
      childrenByParent.set(category.parentId, list);
    } else {
      roots.push(category);
    }
  }

  const tree = roots.map((root) => {
    const children = (childrenByParent.get(root.id) ?? []).map((child) =>
      buildNode(child, spentByCategory, committedByCategory, []),
    );
    return buildNode(root, spentByCategory, committedByCategory, children);
  });

  const leafOrFlat = categories.filter((category) => {
    if (category.parentId) return true;
    return !(childrenByParent.get(category.id)?.length);
  });

  const totalEstimated = leafOrFlat.reduce(
    (sum, item) => sum + toNumber(item.estimatedAmount),
    0,
  );
  const totalSpent = expenses.reduce(
    (sum, item) => sum + toNumber(item.amount),
    0,
  );
  const totalCommitted = procurementItems.reduce(
    (sum, item) => sum + getProcurementCommittedAmount(
      toNumber(item.quantity),
      toNumber(item.estimatedUnitPrice),
      item.isPaid,
    ),
    0,
  );

  return {
    totalEstimated,
    totalSpent,
    totalCommitted,
    totalRemaining: totalEstimated - totalSpent - totalCommitted,
    categories: tree,
  };
}

export async function checkBudgetOverrun(projectId: string) {
  const summary = await getBudgetSummary(projectId);

  function collectLeaves(
    nodes: BudgetCategorySummary[],
  ): BudgetCategorySummary[] {
    const result: BudgetCategorySummary[] = [];
    for (const node of nodes) {
      if (node.hasChildren) {
        result.push(...collectLeaves(node.children));
      } else {
        result.push(node);
      }
    }
    return result;
  }

  const overrunCategories = collectLeaves(summary.categories).filter(
    (category) => category.estimated > 0 && category.usagePercent >= 90,
  );

  if (overrunCategories.length > 0) {
    await createBudgetOverrunNotifications(projectId, overrunCategories);
  }

  return overrunCategories;
}
