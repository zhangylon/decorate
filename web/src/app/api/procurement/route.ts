import { NextResponse } from "next/server";
import { z } from "zod";
import { ProcurementStatus } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  name: z.string().min(1),
  budgetCategoryId: z.string(),
  spec: z.string().optional(),
  quantity: z.number().positive().default(1),
  unit: z.string().default("个"),
  estimatedUnitPrice: z.number().min(0).default(0),
  phase: z.string().optional(),
  requiredByDate: z.string().datetime().optional(),
  status: z.nativeEnum(ProcurementStatus).optional(),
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

  const items = await prisma.procurementItem.findMany({
    where: { projectId: membership.projectId },
    include: { budgetCategory: true },
    orderBy: [{ phase: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(items);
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

  const item = await prisma.procurementItem.create({
    data: {
      projectId: membership.projectId,
      name: parsed.data.name,
      budgetCategoryId: parsed.data.budgetCategoryId,
      spec: parsed.data.spec,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit,
      estimatedUnitPrice: parsed.data.estimatedUnitPrice,
      phase: parsed.data.phase,
      requiredByDate: parsed.data.requiredByDate
        ? new Date(parsed.data.requiredByDate)
        : undefined,
      status: parsed.data.status,
    },
    include: { budgetCategory: true },
  });

  return NextResponse.json(item, { status: 201 });
}
