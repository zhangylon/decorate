import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/cached-auth";
import { getUnreadNotificationCount } from "@/lib/notification-service";
import {
  ensureDefaultProject,
  listUserProjects,
  requireProjectAccess,
} from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;

  const [, unreadCount, memberships, activeMembership, user] = await Promise.all([
    ensureDefaultProject(userId),
    getUnreadNotificationCount(userId),
    listUserProjects(userId),
    requireProjectAccess(userId, "read"),
    prisma.user.findUnique({
      where: { id: userId },
      select: { onboardingCompletedAt: true },
    }),
  ]);

  const projects = memberships.map((item) => ({
    id: item.project.id,
    name: item.project.name,
    role: item.role,
  }));

  return (
    <AppShell
      unreadCount={unreadCount}
      projects={projects}
      activeProjectId={activeMembership?.projectId ?? projects[0]?.id ?? ""}
      showOnboarding={!user?.onboardingCompletedAt}
    >
      {children}
    </AppShell>
  );
}
