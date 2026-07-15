import { getSession } from "@/lib/cached-auth";
import { QuickExpenseForm } from "@/components/quick-expense-form";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function NewExpensePage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "write");
  if (!membership) {
    return <p className="text-slate-600">您没有录入权限</p>;
  }

  const categories = await prisma.budgetCategory.findMany({
    where: { projectId: membership.projectId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });

  const procurementItems = await prisma.procurementItem.findMany({
    where: { projectId: membership.projectId, isPaid: false },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">快速记账</h2>
        <p className="text-slate-600">金额 + 分类，15 秒内完成</p>
      </div>
      <QuickExpenseForm
        categories={categories}
        procurementItems={procurementItems}
      />
    </div>
  );
}
