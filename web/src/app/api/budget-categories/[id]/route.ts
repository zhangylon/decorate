import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { checkBudgetOverrun } from "@/lib/budget-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  estimatedAmount: z.number().min(0).optional(),
  minPrice: z.number().nullable().optional(),
  maxPrice: z.number().nullable().optional(),
  sortOrder: z.number().optional(),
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
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const category = await prisma.budgetCategory.update({
    where: { id },
    data: parsed.data,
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

  await prisma.budgetCategory.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
