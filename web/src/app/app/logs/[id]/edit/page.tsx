import { notFound } from "next/navigation";
import { getSession } from "@/lib/cached-auth";
import { ConstructionLogForm } from "@/components/construction-log-form";
import { ensureProjectPhases } from "@/lib/phase-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

function parsePhotoUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export default async function EditLogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "write");
  if (!membership) {
    return <p className="text-slate-600">您没有编辑权限</p>;
  }

  const { id } = await params;
  await ensureProjectPhases(membership.projectId);

  const [log, phases] = await Promise.all([
    prisma.constructionLog.findFirst({
      where: { id, projectId: membership.projectId },
    }),
    prisma.projectPhase.findMany({
      where: { projectId: membership.projectId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!log) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">编辑施工日志</h2>
      </div>
      <ConstructionLogForm
        phases={phases}
        initial={{
          id: log.id,
          phaseId: log.phaseId,
          logDate: log.logDate.toISOString(),
          title: log.title,
          content: log.content,
          workers: log.workers,
          weather: log.weather,
          photoUrls: parsePhotoUrls(log.photoUrls),
        }}
      />
    </div>
  );
}
