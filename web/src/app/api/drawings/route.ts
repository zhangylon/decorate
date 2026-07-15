import { NextResponse } from "next/server";
import { DrawingCategory } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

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
  const category = searchParams.get("category");

  const drawings = await prisma.drawing.findMany({
    where: {
      projectId: membership.projectId,
      ...(category ? { category: category as DrawingCategory } : {}),
    },
    include: { phase: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(drawings);
}

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.nativeEnum(DrawingCategory).optional(),
  fileUrl: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  fileSize: z.number().optional(),
  phaseId: z.string().nullable().optional(),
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

  if (parsed.data.phaseId) {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: parsed.data.phaseId, projectId: membership.projectId },
    });
    if (!phase) {
      return NextResponse.json({ error: "工序不存在" }, { status: 400 });
    }
  }

  const drawing = await prisma.drawing.create({
    data: {
      projectId: membership.projectId,
      name: parsed.data.name,
      description: parsed.data.description,
      category: parsed.data.category ?? DrawingCategory.other,
      fileUrl: parsed.data.fileUrl,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      fileSize: parsed.data.fileSize,
      phaseId: parsed.data.phaseId ?? null,
      createdById: session.user.id,
    },
    include: { phase: { select: { id: true, name: true } } },
  });

  return NextResponse.json(drawing, { status: 201 });
}
