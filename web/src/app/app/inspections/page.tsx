import { getSession } from "@/lib/cached-auth";
import { InspectionList } from "@/components/inspection-list";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function InspectionsPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const inspections = await prisma.inspection.findMany({
    where: { projectId: membership.projectId },
    include: {
      phase: true,
      items: { select: { id: true, passed: true } },
      issues: { where: { status: "open" }, select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized = inspections.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <InspectionList
      inspections={serialized}
      canEdit={canWrite(membership.role)}
    />
  );
}
