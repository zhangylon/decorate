import { getSession } from "@/lib/cached-auth";
import { ConstructionLogList } from "@/components/construction-log-list";
import { ensureProjectPhases } from "@/lib/phase-service";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

function parsePhotoUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export default async function LogsPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  await ensureProjectPhases(membership.projectId);

  const [logs, phases] = await Promise.all([
    prisma.constructionLog.findMany({
      where: { projectId: membership.projectId },
      include: { phase: { select: { id: true, name: true } } },
      orderBy: { logDate: "desc" },
    }),
    prisma.projectPhase.findMany({
      where: { projectId: membership.projectId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const serialized = logs.map((log) => ({
    id: log.id,
    logDate: log.logDate.toISOString(),
    title: log.title,
    content: log.content,
    workers: log.workers,
    weather: log.weather,
    photoUrls: parsePhotoUrls(log.photoUrls),
    phase: log.phase,
  }));

  return (
    <ConstructionLogList
      logs={serialized}
      phases={phases}
      canEdit={canWrite(membership.role)}
    />
  );
}
