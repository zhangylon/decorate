import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  createProject,
  listUserProjects,
  requireProjectAccess,
} from "@/lib/project-access";
import { ACTIVE_PROJECT_COOKIE } from "@/lib/active-project";
import { cookies } from "next/headers";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const projects = await listUserProjects(session.user.id);
  const activeMembership = await requireProjectAccess(session.user.id, "read");

  return NextResponse.json({
    projects: projects.map((item) => ({
      id: item.project.id,
      name: item.project.name,
      description: item.project.description,
      role: item.role,
      createdAt: item.project.createdAt,
    })),
    activeProjectId: activeMembership?.projectId ?? null,
  });
}

const createSchema = z.object({
  name: z.string().min(1, "项目名称不能为空"),
  description: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "参数无效" },
      { status: 400 },
    );
  }

  const project = await createProject(
    session.user.id,
    parsed.data.name,
    parsed.data.description,
  );

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_PROJECT_COOKIE, project.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });

  return NextResponse.json(project, { status: 201 });
}
