import { prisma } from "@/lib/db";

/** Categories usable for expense/procurement: leaves, or roots with no children. */
export async function listSelectableBudgetCategories(projectId: string) {
  const categories = await prisma.budgetCategory.findMany({
    where: { projectId },
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { children: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return categories
    .filter((c) => c.parentId !== null || c._count.children === 0)
    .map((c) => ({
      id: c.id,
      name: c.parent ? `${c.parent.name} / ${c.name}` : c.name,
      roomId: c.roomId,
    }));
}
