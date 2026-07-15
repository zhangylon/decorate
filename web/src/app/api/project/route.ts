import { NextResponse } from "next/server";
import { ProjectRole } from "@/generated/prisma/client";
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

  const members = await prisma.projectMember.findMany({
    where: { projectId: membership.projectId },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  const invitations = await prisma.invitation.findMany({
    where: { projectId: membership.projectId, status: "pending" },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    project: membership.project,
    role: membership.role,
    members,
    invitations,
  });
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "admin");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const project = await prisma.project.update({
    where: { id: membership.projectId },
    data: parsed.data,
  });

  return NextResponse.json(project);
}

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["member", "viewer"]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "admin");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const invitation = await prisma.invitation.create({
    data: {
      projectId: membership.projectId,
      email: parsed.data.email,
      role: parsed.data.role as ProjectRole,
      invitedById: session.user.id,
    },
  });

  const invitee = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (invitee) {
    await prisma.notification.create({
      data: {
        userId: invitee.id,
        projectId: membership.projectId,
        type: "project_invitation",
        title: "项目邀请",
        body: `您被邀请加入项目「${membership.project.name}」`,
        relatedEntityType: "Invitation",
        relatedEntityId: invitation.id,
      },
    });
  }

  return NextResponse.json(invitation, { status: 201 });
}
