import { NextResponse } from "next/server";
import { DrawingCategory } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  category: z.nativeEnum(DrawingCategory).optional(),
  phaseId: z.string().nullable().optional(),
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

  const existing = await prisma.drawing.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到图纸" }, { status: 404 });
  }

  if (parsed.data.phaseId) {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: parsed.data.phaseId, projectId: membership.projectId },
    });
    if (!phase) {
      return NextResponse.json({ error: "工序不存在" }, { status: 400 });
    }
  }

  const drawing = await prisma.drawing.update({
    where: { id },
    data: parsed.data,
    include: { phase: { select: { id: true, name: true } } },
  });

  return NextResponse.json(drawing);
}

export async function DELETE(
  _request: Request,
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
  const existing = await prisma.drawing.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到图纸" }, { status: 404 });
  }

  await prisma.drawing.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
