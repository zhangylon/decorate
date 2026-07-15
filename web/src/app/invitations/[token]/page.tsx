"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const router = useRouter();
  const [token, setToken] = useState<string>("");
  const [invitation, setInvitation] = useState<{
    email: string;
    project: { name: string };
    role: string;
  } | null>(null);

  useEffect(() => {
    params.then(({ token: t }) => {
      setToken(t);
      fetch(`/api/invitations/${t}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.project) setInvitation(data);
        });
    });
  }, [params]);

  async function respond(action: "accept" | "reject") {
    const res = await fetch(`/api/invitations/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "操作失败");
      return;
    }
    toast.success(action === "accept" ? "已加入项目" : "已拒绝邀请");
    router.push("/app");
  }

  if (!invitation) {
    return <p className="p-8 text-slate-600">加载邀请信息...</p>;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-4">
      <Card className="w-full border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl text-slate-900">项目邀请</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-slate-600">
            您被邀请加入「{invitation.project.name}」，角色：{invitation.role}
          </p>
          <p className="text-sm text-slate-500">邀请邮箱：{invitation.email}</p>
          <div className="flex gap-3">
            <Button
              onClick={() => respond("accept")}
              className="cursor-pointer bg-teal-600 hover:bg-teal-700"
            >
              接受
            </Button>
            <Button
              variant="outline"
              onClick={() => respond("reject")}
              className="cursor-pointer"
            >
              拒绝
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
