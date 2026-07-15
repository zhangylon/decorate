import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  phaseId: z.string().nullable().optional(),
  logDate: z.string().datetime().optional(),
  title: z.string().nullable().optional(),
  content: z.string().min(1).optional(),
  workers: z.string().nullable().optional(),
  weather: z.string().nullable().optional(),
  photoUrls: z.array(z.string()).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "read");
  if (!membership) {
    return NextResponse.json({ error: "无项目" }, { status: 404 });
  }

  const { id } = await params;
  const log = await prisma.constructionLog.findFirst({
    where: { id, projectId: membership.projectId },
    include: { phase: { select: { id: true, name: true } } },
  });

  if (!log) {
    return NextResponse.json({ error: "未找到日志" }, { status: 404 });
  }

  return NextResponse.json(log);
}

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
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const existing = await prisma.constructionLog.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到日志" }, { status: 404 });
  }

  if (parsed.data.phaseId) {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: parsed.data.phaseId, projectId: membership.projectId },
    });
    if (!phase) {
      return NextResponse.json({ error: "工序不存在" }, { status: 400 });
    }
  }

  const log = await prisma.constructionLog.update({
    where: { id },
    data: {
      ...parsed.data,
      logDate: parsed.data.logDate ? new Date(parsed.data.logDate) : undefined,
    },
    include: { phase: { select: { id: true, name: true } } },
  });

  return NextResponse.json(log);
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
  const existing = await prisma.constructionLog.findFirst({
    where: { id, projectId: membership.projectId },
  });
  if (!existing) {
    return NextResponse.json({ error: "未找到日志" }, { status: 404 });
  }

  await prisma.constructionLog.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
