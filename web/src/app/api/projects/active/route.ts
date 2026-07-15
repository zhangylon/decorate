import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { ACTIVE_PROJECT_COOKIE } from "@/lib/active-project";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";

const switchSchema = z.object({
  projectId: z.string().min(1),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const membership = await prisma.projectMember.findUnique({
    where: {
      userId_projectId: {
        userId: session.user.id,
        projectId: parsed.data.projectId,
      },
    },
    include: { project: true },
  });

  if (!membership) {
    return NextResponse.json({ error: "无权访问该项目" }, { status: 403 });
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_PROJECT_COOKIE, parsed.data.projectId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });

  return NextResponse.json({
    projectId: membership.projectId,
    projectName: membership.project.name,
  });
}
