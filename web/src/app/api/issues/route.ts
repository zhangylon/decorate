import { NextResponse } from "next/server";
import { IssueStatus } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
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

  const issues = await prisma.issue.findMany({
    where: { projectId: membership.projectId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(issues);
}

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  inspectionId: z.string().optional(),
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

  const issue = await prisma.issue.create({
    data: {
      projectId: membership.projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      inspectionId: parsed.data.inspectionId,
    },
  });

  return NextResponse.json(issue, { status: 201 });
}

const patchSchema = z.object({
  id: z.string(),
  status: z.nativeEnum(IssueStatus).optional(),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const issue = await prisma.issue.update({
    where: { id: parsed.data.id, projectId: membership.projectId },
    data: {
      status: parsed.data.status,
      resolvedAt: parsed.data.status === "resolved" ? new Date() : null,
    },
  });

  return NextResponse.json(issue);
}
