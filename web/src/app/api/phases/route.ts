import { NextResponse } from "next/server";
import { PhaseStatus } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  ensureProjectPhases,
  syncProcurementRequiredDates,
} from "@/lib/phase-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  await ensureProjectPhases(membership.projectId);

  const phases = await prisma.projectPhase.findMany({
    where: { projectId: membership.projectId },
    orderBy: { sortOrder: "asc" },
    include: {
      inspections: { select: { id: true, title: true, status: true } },
    },
  });

  return NextResponse.json(phases);
}

const updateSchema = z.object({
  plannedStart: z.string().datetime().nullable().optional(),
  plannedEnd: z.string().datetime().nullable().optional(),
  actualStart: z.string().datetime().nullable().optional(),
  actualEnd: z.string().datetime().nullable().optional(),
  status: z.nativeEnum(PhaseStatus).optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { id, ...data } = body as { id: string } & z.infer<typeof updateSchema>;
  if (!id) {
    return NextResponse.json({ error: "缺少工序 ID" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(data);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const phase = await prisma.projectPhase.update({
    where: { id, projectId: membership.projectId },
    data: {
      ...parsed.data,
      plannedStart:
        parsed.data.plannedStart === null
          ? null
          : parsed.data.plannedStart
            ? new Date(parsed.data.plannedStart)
            : undefined,
      plannedEnd:
        parsed.data.plannedEnd === null
          ? null
          : parsed.data.plannedEnd
            ? new Date(parsed.data.plannedEnd)
            : undefined,
      actualStart:
        parsed.data.actualStart === null
          ? null
          : parsed.data.actualStart
            ? new Date(parsed.data.actualStart)
            : undefined,
      actualEnd:
        parsed.data.actualEnd === null
          ? null
          : parsed.data.actualEnd
            ? new Date(parsed.data.actualEnd)
            : undefined,
    },
  });

  await syncProcurementRequiredDates(membership.projectId);

  return NextResponse.json(phase);
}
