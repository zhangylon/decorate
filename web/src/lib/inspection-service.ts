import { InspectionStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { INSPECTION_TEMPLATES } from "@/lib/templates/inspection-template";

export async function createInspectionFromTemplate(
  projectId: string,
  phaseName: string,
  phaseId?: string,
) {
  const template = INSPECTION_TEMPLATES[phaseName];
  if (!template) {
    throw new Error("该工序暂无验收模板");
  }

  const existing = await prisma.inspection.findFirst({
    where: { projectId, phaseId: phaseId ?? undefined, title: `${phaseName}验收` },
  });
  if (existing) return existing;

  return prisma.inspection.create({
    data: {
      projectId,
      phaseId,
      title: `${phaseName}验收`,
      status: InspectionStatus.pending,
      items: {
        create: template.map((item, index) => ({
          title: item.title,
          description: item.description,
          sortOrder: index + 1,
        })),
      },
    },
    include: { items: { orderBy: { sortOrder: "asc" } }, phase: true },
  });
}

export async function updateInspectionStatus(inspectionId: string) {
  const inspection = await prisma.inspection.findUnique({
    where: { id: inspectionId },
    include: { items: true },
  });
  if (!inspection) return;

  const total = inspection.items.length;
  const checked = inspection.items.filter((i) => i.passed !== null).length;
  const failed = inspection.items.some((i) => i.passed === false);

  let status: InspectionStatus = InspectionStatus.pending;
  if (checked === 0) {
    status = InspectionStatus.pending;
  } else if (checked < total) {
    status = InspectionStatus.in_progress;
  } else if (failed) {
    status = InspectionStatus.failed;
  } else {
    status = InspectionStatus.passed;
  }

  await prisma.inspection.update({
    where: { id: inspectionId },
    data: {
      status,
      inspectedAt: checked === total ? new Date() : null,
    },
  });

  return status;
}
