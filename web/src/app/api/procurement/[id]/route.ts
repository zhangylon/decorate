import { NextResponse } from "next/server";
import { z } from "zod";
import { ProcurementStatus } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  spec: z.string().nullable().optional(),
  quantity: z.number().positive().optional(),
  unit: z.string().optional(),
  estimatedUnitPrice: z.number().min(0).optional(),
  phase: z.string().nullable().optional(),
  requiredByDate: z.string().datetime().nullable().optional(),
  status: z.nativeEnum(ProcurementStatus).optional(),
  budgetCategoryId: z.string().optional(),
  isPaid: z.boolean().optional(),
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
  const existing = await prisma.procurementItem.findFirst({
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

  const item = await prisma.procurementItem.update({
    where: { id },
    data: {
      ...parsed.data,
      requiredByDate:
        parsed.data.requiredByDate === null
          ? null
          : parsed.data.requiredByDate
            ? new Date(parsed.data.requiredByDate)
            : undefined,
    },
    include: { budgetCategory: true },
  });

  return NextResponse.json(item);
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
  await prisma.procurementItem.deleteMany({
    where: { id, projectId: membership.projectId },
  });

  return NextResponse.json({ ok: true });
}
