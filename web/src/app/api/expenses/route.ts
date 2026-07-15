import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { checkBudgetOverrun } from "@/lib/budget-service";
import { requireProjectAccess } from "@/lib/project-access";
import { assertRoomInProject } from "@/lib/room-utils";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  budgetCategoryId: z.string(),
  amount: z.number().positive(),
  note: z.string().optional(),
  receiptUrl: z.string().optional(),
  procurementItemId: z.string().optional(),
  roomId: z.string().nullable().optional(),
  recordedAt: z.string().datetime().optional(),
});

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId");

  const expenses = await prisma.expense.findMany({
    where: {
      projectId: membership.projectId,
      ...(categoryId ? { budgetCategoryId: categoryId } : {}),
    },
    include: {
      budgetCategory: true,
      procurementItem: true,
      room: { select: { id: true, name: true } },
    },
    orderBy: { recordedAt: "desc" },
  });

  return NextResponse.json(expenses);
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

  const category = await prisma.budgetCategory.findFirst({
    where: {
      id: parsed.data.budgetCategoryId,
      projectId: membership.projectId,
    },
  });
  if (!category) {
    return NextResponse.json({ error: "预算分类不存在" }, { status: 400 });
  }

  const roomOk = await assertRoomInProject(
    membership.projectId,
    parsed.data.roomId,
  );
  if (!roomOk) {
    return NextResponse.json({ error: "房间无效" }, { status: 400 });
  }

  const expense = await prisma.$transaction(async (tx) => {
    const created = await tx.expense.create({
      data: {
        projectId: membership.projectId,
        budgetCategoryId: parsed.data.budgetCategoryId,
        amount: parsed.data.amount,
        note: parsed.data.note,
        receiptUrl: parsed.data.receiptUrl,
        procurementItemId: parsed.data.procurementItemId,
        roomId: parsed.data.roomId ?? null,
        recordedAt: parsed.data.recordedAt
          ? new Date(parsed.data.recordedAt)
          : new Date(),
      },
      include: {
        budgetCategory: true,
        procurementItem: true,
        room: { select: { id: true, name: true } },
      },
    });

    if (parsed.data.procurementItemId) {
      await tx.procurementItem.update({
        where: { id: parsed.data.procurementItemId },
        data: { isPaid: true, status: "accepted" },
      });
    }

    return created;
  });

  await checkBudgetOverrun(membership.projectId);

  return NextResponse.json(expense, { status: 201 });
}
