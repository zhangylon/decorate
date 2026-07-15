"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getNotificationHref } from "@/lib/notification-links";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  type: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
};

export function NotificationList({
  notifications,
}: {
  notifications: NotificationItem[];
}) {
  const router = useRouter();

  async function markRead(id: string) {
    const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    if (!res.ok) {
      toast.error("标记失败");
      return;
    }
    router.refresh();
  }

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_all" }),
    });
    if (!res.ok) {
      toast.error("操作失败");
      return;
    }
    toast.success("已全部标为已读");
    router.refresh();
  }

  async function openNotification(notification: NotificationItem) {
    if (!notification.readAt) {
      await markRead(notification.id);
    }
    const href = getNotificationHref(
      notification.type,
      notification.relatedEntityType,
      notification.relatedEntityId,
    );
    if (href) {
      router.push(href);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">通知中心</h2>
          <p className="text-slate-600">站内通知，点击可跳转相关页面</p>
        </div>
        <Button
          variant="outline"
          onClick={markAllRead}
          className="cursor-pointer"
        >
          全部已读
        </Button>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">全部通知</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {notifications.length === 0 ? (
            <p className="py-8 text-center text-slate-500">暂无通知</p>
          ) : (
            notifications.map((notification) => {
              const href = getNotificationHref(
                notification.type,
                notification.relatedEntityType,
                notification.relatedEntityId,
              );

              return (
                <div
                  key={notification.id}
                  role={href ? "button" : undefined}
                  tabIndex={href ? 0 : undefined}
                  onClick={() => href && openNotification(notification)}
                  onKeyDown={(e) => {
                    if (href && (e.key === "Enter" || e.key === " ")) {
                      openNotification(notification);
                    }
                  }}
                  className={`rounded-lg border p-4 transition-colors duration-200 ${
                    notification.readAt
                      ? "border-slate-200 bg-white"
                      : "border-teal-200 bg-teal-50"
                  } ${href ? "cursor-pointer hover:border-teal-300" : ""}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-slate-900">
                        {notification.title}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {notification.body}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(notification.createdAt).toLocaleString("zh-CN")}
                      </p>
                    </div>
                    {!notification.readAt && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          markRead(notification.id);
                        }}
                        className="cursor-pointer shrink-0"
                      >
                        标为已读
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
