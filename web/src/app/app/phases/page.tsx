import Link from "next/link";
import { getSession } from "@/lib/cached-auth";
import { PhaseSchedule } from "@/components/phase-schedule";
import { ensureProjectPhases } from "@/lib/phase-service";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/db";

export default async function PhasesPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  await ensureProjectPhases(membership.projectId);

  const [phases, procurementItems] = await Promise.all([
    prisma.projectPhase.findMany({
      where: { projectId: membership.projectId },
      orderBy: { sortOrder: "asc" },
      include: {
        inspections: {
          select: { id: true, title: true, status: true },
        },
      },
    }),
    prisma.procurementItem.findMany({
      where: { projectId: membership.projectId },
      select: { id: true, name: true, phase: true, status: true },
    }),
  ]);

  const serializedPhases = phases.map((phase) => ({
    ...phase,
    plannedStart: phase.plannedStart?.toISOString() ?? null,
    plannedEnd: phase.plannedEnd?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">工序排期</h2>
          <p className="text-slate-600">
            设置各工序计划日期，关联材料采购与节点验收
          </p>
        </div>
        <Link
          href="/app/gantt"
          className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer")}
        >
          甘特图视图
        </Link>
      </div>
      <PhaseSchedule
        phases={serializedPhases}
        procurementItems={procurementItems}
        canEdit={canWrite(membership.role)}
      />
    </div>
  );
}
