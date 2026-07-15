import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  phaseId: z.string().nullable().optional(),
  logDate: z.string().datetime().optional(),
  title: z.string().optional(),
  content: z.string().min(1),
  workers: z.string().optional(),
  weather: z.string().optional(),
  photoUrls: z.array(z.string()).optional(),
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
  const phaseId = searchParams.get("phaseId");

  const logs = await prisma.constructionLog.findMany({
    where: {
      projectId: membership.projectId,
      ...(phaseId ? { phaseId } : {}),
    },
    include: { phase: { select: { id: true, name: true } } },
    orderBy: { logDate: "desc" },
  });

  return NextResponse.json(logs);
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

  if (parsed.data.phaseId) {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: parsed.data.phaseId, projectId: membership.projectId },
    });
    if (!phase) {
      return NextResponse.json({ error: "工序不存在" }, { status: 400 });
    }
  }

  const log = await prisma.constructionLog.create({
    data: {
      projectId: membership.projectId,
      phaseId: parsed.data.phaseId ?? null,
      logDate: parsed.data.logDate ? new Date(parsed.data.logDate) : new Date(),
      title: parsed.data.title,
      content: parsed.data.content,
      workers: parsed.data.workers,
      weather: parsed.data.weather,
      photoUrls: parsed.data.photoUrls ?? [],
      createdById: session.user.id,
    },
    include: { phase: { select: { id: true, name: true } } },
  });

  return NextResponse.json(log, { status: 201 });
}
