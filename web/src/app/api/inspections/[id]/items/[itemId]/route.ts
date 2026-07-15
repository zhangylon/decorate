import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { updateInspectionStatus } from "@/lib/inspection-service";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  passed: z.boolean().nullable(),
  photoUrl: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; itemId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id, itemId } = await params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const inspection = await prisma.inspection.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!inspection) {
    return NextResponse.json({ error: "未找到验收单" }, { status: 404 });
  }

  const item = await prisma.inspectionItem.update({
    where: { id: itemId, inspectionId: id },
    data: parsed.data,
  });

  await updateInspectionStatus(id);

  if (parsed.data.passed === false) {
    await prisma.issue.create({
      data: {
        projectId: membership.projectId,
        inspectionId: id,
        title: `验收未通过：${item.title}`,
        description: item.description ?? undefined,
      },
    });
  }

  return NextResponse.json(item);
}
