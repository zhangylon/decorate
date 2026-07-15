import { NextResponse } from "next/server";
import { ProjectRole } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import {
  notifyInvitationAccepted,
  notifyInvitationRejected,
} from "@/lib/notification-service";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { project: true },
  });
  if (!invitation) {
    return NextResponse.json({ error: "邀请不存在" }, { status: 404 });
  }
  return NextResponse.json(invitation);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { token } = await params;
  const body = await request.json();
  const action = body.action as "accept" | "reject";

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { project: true },
  });

  if (!invitation || invitation.status !== "pending") {
    return NextResponse.json({ error: "邀请无效" }, { status: 404 });
  }

  if (invitation.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return NextResponse.json({ error: "邮箱不匹配" }, { status: 403 });
  }

  if (action === "reject") {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "rejected" },
    });

    const owner = await prisma.projectMember.findFirst({
      where: { projectId: invitation.projectId, role: ProjectRole.owner },
    });
    if (owner) {
      await notifyInvitationRejected(
        invitation.projectId,
        owner.userId,
        invitation.email,
      );
    }

    return NextResponse.json({ status: "rejected" });
  }

  await prisma.$transaction(async (tx) => {
    await tx.invitation.update({
      where: { id: invitation.id },
      data: { status: "accepted" },
    });

    await tx.projectMember.upsert({
      where: {
        userId_projectId: {
          userId: session.user!.id,
          projectId: invitation.projectId,
        },
      },
      update: { role: invitation.role },
      create: {
        userId: session.user!.id,
        projectId: invitation.projectId,
        role: invitation.role,
      },
    });
  });

  const owner = await prisma.projectMember.findFirst({
    where: { projectId: invitation.projectId, role: ProjectRole.owner },
  });
  if (owner) {
    await notifyInvitationAccepted(
      invitation.projectId,
      owner.userId,
      invitation.email,
      invitation.role,
    );
  }

  return NextResponse.json({ status: "accepted" });
}
