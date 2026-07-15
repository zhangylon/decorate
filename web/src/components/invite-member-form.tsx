"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InviteMemberForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "viewer">("member");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "邀请失败");
      toast.success("邀请已发送");
      setEmail("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "邀请失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">邀请成员</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-[1fr_180px_auto]">
          <div className="space-y-2">
            <Label htmlFor="invite-email">邮箱</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role">角色</Label>
            <Select value={role} onValueChange={(v) => setRole(v as "member" | "viewer")}>
              <SelectTrigger id="invite-role" className="cursor-pointer">
                <SelectValue
                  labels={{
                    member: "可编辑",
                    viewer: "只读",
                  }}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">可编辑</SelectItem>
                <SelectItem value="viewer">只读</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer bg-teal-600 hover:bg-teal-700 md:w-auto"
            >
              {loading ? "发送中..." : "发送邀请"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
