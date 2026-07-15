"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ProjectNameForm({
  initialName,
  initialDescription,
  canEdit,
}: {
  initialName: string;
  initialDescription: string | null;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/project", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("保存失败");
      toast.success("项目信息已更新");
      router.refresh();
    } catch {
      toast.error("保存失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">项目信息</CardTitle>
      </CardHeader>
      <CardContent>
        {canEdit ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">项目名称</Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-desc">项目描述</Label>
              <Input
                id="edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="cursor-pointer bg-teal-600 hover:bg-teal-700"
            >
              {loading ? "保存中..." : "保存"}
            </Button>
          </form>
        ) : (
          <div className="space-y-1">
            <p className="font-medium text-slate-900">{initialName}</p>
            {initialDescription && (
              <p className="text-sm text-slate-600">{initialDescription}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
