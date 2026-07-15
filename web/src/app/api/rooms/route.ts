import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  name: z.string().min(1).max(64),
  sortOrder: z.number().int().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  const rooms = await prisma.room.findMany({
    where: { projectId: membership.projectId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(rooms);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const name = parsed.data.name.trim();
  if (!name) {
    return NextResponse.json({ error: "房间名称不能为空" }, { status: 400 });
  }

  const existing = await prisma.room.findFirst({
    where: { projectId: membership.projectId, name },
  });
  if (existing) {
    return NextResponse.json({ error: "同名房间已存在" }, { status: 400 });
  }

  const maxSort = await prisma.room.aggregate({
    where: { projectId: membership.projectId },
    _max: { sortOrder: true },
  });

  const room = await prisma.room.create({
    data: {
      projectId: membership.projectId,
      name,
      sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? -1) + 1,
      notes: parsed.data.notes ?? null,
    },
  });

  return NextResponse.json(room, { status: 201 });
}
