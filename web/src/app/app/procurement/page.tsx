import { getSession } from "@/lib/cached-auth";
import { ProcurementPageClient } from "@/components/procurement-page-client";
import { listSelectableBudgetCategories } from "@/lib/budget-category-options";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function ProcurementPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const [items, categories] = await Promise.all([
    prisma.procurementItem.findMany({
      where: { projectId: membership.projectId },
      include: { budgetCategory: true },
      orderBy: [{ phase: "asc" }, { name: "asc" }],
    }),
    listSelectableBudgetCategories(membership.projectId),
  ]);

  const serialized = items.map((item) => ({
    ...item,
    quantity: Number(item.quantity),
    estimatedUnitPrice: Number(item.estimatedUnitPrice),
    requiredByDate: item.requiredByDate?.toISOString() ?? null,
  }));

  return (
    <ProcurementPageClient
      items={serialized}
      categories={categories}
      canEdit={canWrite(membership.role)}
    />
  );
}
