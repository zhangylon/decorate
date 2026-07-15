import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "@/lib/db";

export const ACTIVE_PROJECT_COOKIE = "active-project-id";

export const getActiveProjectId = cache(async (userId: string) => {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(ACTIVE_PROJECT_COOKIE)?.value;

  if (fromCookie) {
    const membership = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: { userId, projectId: fromCookie },
      },
    });
    if (membership) {
      return fromCookie;
    }
  }

  const first = await prisma.projectMember.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
  return first?.projectId ?? null;
});
