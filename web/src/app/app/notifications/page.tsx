import { getSession } from "@/lib/cached-auth";
import { NotificationList } from "@/components/notification-list";
import { prisma } from "@/lib/db";

export default async function NotificationsPage() {
  const session = await getSession();
  const notifications = await prisma.notification.findMany({
    where: { userId: session!.user!.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const serialized = notifications.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    readAt: item.readAt?.toISOString() ?? null,
  }));

  return <NotificationList notifications={serialized} />;
}
