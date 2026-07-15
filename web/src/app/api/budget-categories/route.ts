import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { assertRoomInProject } from "@/lib/room-utils";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  name: z.string().min(1),
  estimatedAmount: z.number().min(0),
  minPrice: z.number().nullable().optional(),
  maxPrice: z.number().nullable().optional(),
  sortOrder: z.number().optional(),
  parentId: z.string().nullable().optional(),
  roomId: z.string().nullable().optional(),
  plan: z.string().max(2000).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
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

  const categories = await prisma.budgetCategory.findMany({
    where: { projectId: membership.projectId },
    include: { room: { select: { id: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(categories);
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

  const parentId = parsed.data.parentId ?? null;
  let roomId = parsed.data.roomId ?? null;

  if (parentId) {
    const parent = await prisma.budgetCategory.findFirst({
      where: { id: parentId, projectId: membership.projectId },
    });
    if (!parent) {
      return NextResponse.json({ error: "父级分项不存在" }, { status: 400 });
    }
    if (parent.parentId) {
      return NextResponse.json(
        { error: "仅支持两级预算分项" },
        { status: 400 },
      );
    }
  } else {
    // 顶级分项不关联房间
    roomId = null;
  }

  const roomOk = await assertRoomInProject(membership.projectId, roomId);
  if (!roomOk) {
    return NextResponse.json({ error: "房间无效" }, { status: 400 });
  }

  const { parentId: _p, roomId: _r, ...rest } = parsed.data;
  const lastSibling = await prisma.budgetCategory.findFirst({
    where: {
      projectId: membership.projectId,
      parentId,
    },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });

  const category = await prisma.budgetCategory.create({
    data: {
      projectId: membership.projectId,
      parentId,
      roomId,
      ...rest,
      sortOrder: rest.sortOrder ?? (lastSibling?.sortOrder ?? -1) + 1,
    },
    include: { room: { select: { id: true, name: true } } },
  });

  if (parentId) {
    await prisma.budgetCategory.update({
      where: { id: parentId },
      data: { roomId: null },
    });
  }

  return NextResponse.json(category, { status: 201 });
}
