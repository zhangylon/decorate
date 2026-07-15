import Link from "next/link";
import { getSession } from "@/lib/cached-auth";
import { PhaseGantt } from "@/components/phase-gantt";
import { ensureProjectPhases } from "@/lib/phase-service";
import { requireProjectAccess } from "@/lib/project-access";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/db";

export default async function GanttPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  await ensureProjectPhases(membership.projectId);

  const phases = await prisma.projectPhase.findMany({
    where: { projectId: membership.projectId },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      sortOrder: true,
      plannedStart: true,
      plannedEnd: true,
      status: true,
    },
  });

  const serialized = phases.map((phase) => ({
    ...phase,
    plannedStart: phase.plannedStart?.toISOString() ?? null,
    plannedEnd: phase.plannedEnd?.toISOString() ?? null,
    status: phase.status,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">甘特图</h2>
          <p className="text-slate-600">工序计划时间线一览</p>
        </div>
        <Link
          href="/app/phases"
          className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer")}
        >
          编辑排期
        </Link>
      </div>
      <PhaseGantt phases={serialized} />
    </div>
  );
}
