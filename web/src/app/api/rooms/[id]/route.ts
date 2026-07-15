import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).max(64).optional(),
  sortOrder: z.number().int().optional(),
  notes: z.string().max(500).nullable().optional(),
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
  const existing = await prisma.room.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  if (parsed.data.name !== undefined) {
    const name = parsed.data.name.trim();
    if (!name) {
      return NextResponse.json({ error: "房间名称不能为空" }, { status: 400 });
    }
    const duplicate = await prisma.room.findFirst({
      where: {
        projectId: membership.projectId,
        name,
        NOT: { id },
      },
    });
    if (duplicate) {
      return NextResponse.json({ error: "同名房间已存在" }, { status: 400 });
    }
    parsed.data.name = name;
  }

  const room = await prisma.room.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json(room);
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
  const existing = await prisma.room.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  await prisma.room.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
