import { getSession } from "@/lib/cached-auth";
import { ExpensesList } from "@/components/expenses-list";
import { listSelectableBudgetCategories } from "@/lib/budget-category-options";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function ExpensesPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const [expenses, categories] = await Promise.all([
    prisma.expense.findMany({
      where: { projectId: membership.projectId },
      include: {
        budgetCategory: true,
        procurementItem: true,
        room: { select: { id: true, name: true } },
      },
      orderBy: { recordedAt: "desc" },
    }),
    listSelectableBudgetCategories(membership.projectId),
  ]);

  const serialized = expenses.map((expense) => ({
    id: expense.id,
    amount: Number(expense.amount),
    note: expense.note,
    receiptUrl: expense.receiptUrl,
    recordedAt: expense.recordedAt.toISOString(),
    budgetCategory: expense.budgetCategory,
    procurementItem: expense.procurementItem,
    room: expense.room,
  }));

  return <ExpensesList expenses={serialized} categories={categories} />;
}
