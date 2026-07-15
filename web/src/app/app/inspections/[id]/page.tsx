import { notFound } from "next/navigation";
import { getSession } from "@/lib/cached-auth";
import { InspectionDetail } from "@/components/inspection-detail";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function InspectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const { id } = await params;
  const inspection = await prisma.inspection.findFirst({
    where: { id, projectId: membership.projectId },
    include: {
      phase: true,
      items: { orderBy: { sortOrder: "asc" } },
      issues: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!inspection) {
    notFound();
  }

  return (
    <InspectionDetail
      inspection={inspection}
      canEdit={canWrite(membership.role)}
    />
  );
}
