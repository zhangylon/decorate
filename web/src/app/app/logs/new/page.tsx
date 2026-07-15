import { getSession } from "@/lib/cached-auth";
import { ConstructionLogForm } from "@/components/construction-log-form";
import { ensureProjectPhases } from "@/lib/phase-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function NewLogPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "write");
  if (!membership) {
    return <p className="text-slate-600">您没有录入权限</p>;
  }

  await ensureProjectPhases(membership.projectId);

  const phases = await prisma.projectPhase.findMany({
    where: { projectId: membership.projectId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">写施工日志</h2>
        <p className="text-slate-600">记录今日施工进展与现场情况</p>
      </div>
      <ConstructionLogForm phases={phases} />
    </div>
  );
}
