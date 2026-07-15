import { getSession } from "@/lib/cached-auth";
import { ExpensesList } from "@/components/expenses-list";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function ExpensesPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const [expenses, categories] = await Promise.all([
    prisma.expense.findMany({
      where: { projectId: membership.projectId },
      include: { budgetCategory: true, procurementItem: true },
      orderBy: { recordedAt: "desc" },
    }),
    prisma.budgetCategory.findMany({
      where: { projectId: membership.projectId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const serialized = expenses.map((expense) => ({
    id: expense.id,
    amount: Number(expense.amount),
    note: expense.note,
    receiptUrl: expense.receiptUrl,
    recordedAt: expense.recordedAt.toISOString(),
    budgetCategory: expense.budgetCategory,
    procurementItem: expense.procurementItem,
  }));

  return <ExpensesList expenses={serialized} categories={categories} />;
}
