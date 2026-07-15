import { PhaseStatus } from "@/generated/prisma/client";
import { cache } from "react";
import { PROCUREMENT_PHASES } from "@/lib/templates/procurement-template";
import { prisma } from "@/lib/db";

export const ensureProjectPhases = cache(async (projectId: string) => {
  const existing = await prisma.projectPhase.count({ where: { projectId } });
  if (existing > 0) return;

  await prisma.projectPhase.createMany({
    data: PROCUREMENT_PHASES.map((name, index) => ({
      projectId,
      name,
      sortOrder: index + 1,
      status: PhaseStatus.not_started,
    })),
  });
});

export async function syncProcurementRequiredDates(projectId: string) {
  const phases = await prisma.projectPhase.findMany({
    where: { projectId, plannedStart: { not: null } },
  });

  for (const phase of phases) {
    if (!phase.plannedStart) continue;
    await prisma.procurementItem.updateMany({
      where: {
        projectId,
        phase: phase.name,
        requiredByDate: null,
      },
      data: { requiredByDate: phase.plannedStart },
    });
  }
}
