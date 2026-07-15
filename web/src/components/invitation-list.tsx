"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Invitation = {
  id: string;
  email: string;
  role: string;
  token: string;
};

export function InvitationList({ invitations }: { invitations: Invitation[] }) {
  if (invitations.length === 0) return null;

  async function copyLink(token: string) {
    const url = `${window.location.origin}/invitations/${token}`;
    await navigator.clipboard.writeText(url);
    toast.success("邀请链接已复制");
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">待处理邀请</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {invitations.map((invitation) => (
          <div
            key={invitation.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
          >
            <div>
              <p className="font-medium text-slate-900">{invitation.email}</p>
              <p className="text-sm text-slate-500">角色：{invitation.role}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyLink(invitation.token)}
              className="cursor-pointer"
            >
              复制邀请链接
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
