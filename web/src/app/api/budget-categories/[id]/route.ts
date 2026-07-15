import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { checkBudgetOverrun } from "@/lib/budget-service";
import { requireProjectAccess } from "@/lib/project-access";
import { assertRoomInProject } from "@/lib/room-utils";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  estimatedAmount: z.number().min(0).optional(),
  minPrice: z.number().nullable().optional(),
  maxPrice: z.number().nullable().optional(),
  sortOrder: z.number().optional(),
  roomId: z.string().nullable().optional(),
  plan: z.string().max(2000).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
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
  const existing = await prisma.budgetCategory.findFirst({
    where: { id, projectId: membership.projectId },
    include: { _count: { select: { children: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const data = { ...parsed.data };

  // 有子项或本身是顶级：不允许保留房间；仅叶子子项可挂房间
  const isRoot = !existing.parentId;
  const hasChildren = existing._count.children > 0;
  if (isRoot || hasChildren) {
    data.roomId = null;
  } else if (data.roomId !== undefined) {
    const roomOk = await assertRoomInProject(
      membership.projectId,
      data.roomId,
    );
    if (!roomOk) {
      return NextResponse.json({ error: "房间无效" }, { status: 400 });
    }
  }

  // 有子项时预估金额由子项汇总，忽略直接写入的 estimated（仍允许改名称等）
  if (hasChildren && data.estimatedAmount !== undefined) {
    delete data.estimatedAmount;
  }

  const category = await prisma.budgetCategory.update({
    where: { id },
    data,
    include: { room: { select: { id: true, name: true } } },
  });

  await checkBudgetOverrun(membership.projectId);

  return NextResponse.json(category);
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
  const existing = await prisma.budgetCategory.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  const linked = await prisma.expense.count({
    where: { budgetCategoryId: id },
  });
  const linkedProcurement = await prisma.procurementItem.count({
    where: { budgetCategoryId: id },
  });
  if (linked > 0 || linkedProcurement > 0) {
    return NextResponse.json(
      { error: "该分项已有支出或采购记录，无法删除" },
      { status: 400 },
    );
  }

  const childLinked = await prisma.expense.count({
    where: { budgetCategory: { parentId: id } },
  });
  const childProc = await prisma.procurementItem.count({
    where: { budgetCategory: { parentId: id } },
  });
  if (childLinked > 0 || childProc > 0) {
    return NextResponse.json(
      { error: "子分项仍有支出或采购记录，无法删除" },
      { status: 400 },
    );
  }

  await prisma.budgetCategory.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
