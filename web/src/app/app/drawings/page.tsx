import { getSession } from "@/lib/cached-auth";
import { DrawingList } from "@/components/drawing-list";
import { ensureProjectPhases } from "@/lib/phase-service";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function DrawingsPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  await ensureProjectPhases(membership.projectId);

  const [drawings, phases] = await Promise.all([
    prisma.drawing.findMany({
      where: { projectId: membership.projectId },
      include: { phase: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.projectPhase.findMany({
      where: { projectId: membership.projectId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const serialized = drawings.map((drawing) => ({
    ...drawing,
    createdAt: drawing.createdAt.toISOString(),
  }));

  return (
    <DrawingList
      drawings={serialized}
      phases={phases}
      canEdit={canWrite(membership.role)}
    />
  );
}
