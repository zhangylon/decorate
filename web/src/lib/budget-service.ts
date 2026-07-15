import { prisma } from "@/lib/db";
import { createBudgetOverrunNotifications } from "@/lib/notification-service";
import { getProcurementCommittedAmount, toNumber } from "@/lib/budget-utils";

export async function getBudgetSummary(projectId: string) {
  const categories = await prisma.budgetCategory.findMany({
    where: { projectId },
    orderBy: { sortOrder: "asc" },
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

  const categorySummaries = categories.map((category) => {
    const estimated = toNumber(category.estimatedAmount);
    const spent = spentByCategory.get(category.id) ?? 0;
    const committed = committedByCategory.get(category.id) ?? 0;
    const used = spent + committed;
    const remaining = estimated - used;
    const usagePercent = estimated > 0 ? (used / estimated) * 100 : 0;

    return {
      id: category.id,
      name: category.name,
      estimated,
      spent,
      committed,
      remaining,
      usagePercent,
      minPrice: category.minPrice ? toNumber(category.minPrice) : null,
      maxPrice: category.maxPrice ? toNumber(category.maxPrice) : null,
      sortOrder: category.sortOrder,
    };
  });

  const totalEstimated = categorySummaries.reduce(
    (sum, item) => sum + item.estimated,
    0,
  );
  const totalSpent = categorySummaries.reduce((sum, item) => sum + item.spent, 0);
  const totalCommitted = categorySummaries.reduce(
    (sum, item) => sum + item.committed,
    0,
  );

  return {
    totalEstimated,
    totalSpent,
    totalCommitted,
    totalRemaining: totalEstimated - totalSpent - totalCommitted,
    categories: categorySummaries,
  };
}

export async function checkBudgetOverrun(projectId: string) {
  const summary = await getBudgetSummary(projectId);
  const overrunCategories = summary.categories.filter(
    (category) => category.estimated > 0 && category.usagePercent >= 90,
  );

  if (overrunCategories.length > 0) {
    await createBudgetOverrunNotifications(projectId, overrunCategories);
  }

  return overrunCategories;
}
