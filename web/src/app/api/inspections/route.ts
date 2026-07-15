import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { createInspectionFromTemplate } from "@/lib/inspection-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  const inspections = await prisma.inspection.findMany({
    where: { projectId: membership.projectId },
    include: {
      phase: true,
      items: { orderBy: { sortOrder: "asc" } },
      issues: { where: { status: "open" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(inspections);
}

const createSchema = z.object({
  phaseName: z.string().min(1),
  phaseId: z.string().optional(),
});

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

  try {
    const inspection = await createInspectionFromTemplate(
      membership.projectId,
      parsed.data.phaseName,
      parsed.data.phaseId,
    );
    return NextResponse.json(inspection, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 400 },
    );
  }
}
