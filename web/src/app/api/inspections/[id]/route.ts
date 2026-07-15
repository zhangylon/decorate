import { NextResponse } from "next/server";
import { InspectionStatus } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { updateInspectionStatus } from "@/lib/inspection-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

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
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  return NextResponse.json(inspection);
}

const updateSchema = z.object({
  notes: z.string().nullable().optional(),
  status: z.nativeEnum(InspectionStatus).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const inspection = await prisma.inspection.update({
    where: { id, projectId: membership.projectId },
    data: parsed.data,
    include: { items: true, phase: true, issues: true },
  });

  return NextResponse.json(inspection);
}
