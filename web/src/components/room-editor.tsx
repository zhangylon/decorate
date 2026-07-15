"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Room = {
  id: string;
  name: string;
  sortOrder: number;
  notes: string | null;
};

type FormState = {
  name: string;
  notes: string;
};

const emptyForm: FormState = { name: "", notes: "" };

export function RoomEditor({
  rooms,
  canEdit,
}: {
  rooms: Room[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(room: Room) {
    setEditing(room);
    setForm({ name: room.name, notes: room.notes ?? "" });
    setDialogOpen(true);
  }

  function closeDialog(open: boolean) {
    setDialogOpen(open);
    if (!open) {
      setEditing(null);
      setForm(emptyForm);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      toast.error("请输入房间名称");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name,
        notes: form.notes.trim() || null,
      };

      const res = editing
        ? await fetch(`/api/rooms/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? (editing ? "保存失败" : "添加失败"));
      }

      toast.success(editing ? "房间已更新" : "房间已添加");
      closeDialog(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "操作失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(room: Room) {
    if (!confirm(`确定删除房间「${room.name}」？关联的预算与支出仅清空房间，不会删除记录。`)) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${room.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("删除失败");
      toast.success("房间已删除");
      router.refresh();
    } catch {
      toast.error("删除失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">共 {rooms.length} 个房间</p>
        {canEdit && (
          <Button
            onClick={openCreate}
            className="cursor-pointer bg-teal-600 hover:bg-teal-700"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            新增房间
          </Button>
        )}
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          {rooms.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-slate-500">暂无房间数据</p>
              {canEdit && (
                <Button
                  onClick={openCreate}
                  variant="outline"
                  className="mt-4 cursor-pointer"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  新增第一个房间
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                    <th className="w-16 px-6 py-3 font-medium">序号</th>
                    <th className="px-6 py-3 font-medium">房间名称</th>
                    <th className="px-6 py-3 font-medium">备注</th>
                    {canEdit && (
                      <th className="w-40 px-6 py-3 text-right font-medium">
                        操作
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room, index) => (
                    <tr
                      key={room.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-3.5 text-slate-500">{index + 1}</td>
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        {room.name}
                      </td>
                      <td className="max-w-xs truncate px-6 py-3.5 text-slate-500">
                        {room.notes || "—"}
                      </td>
                      {canEdit && (
                        <td className="px-6 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEdit(room)}
                              disabled={loading}
                              className="cursor-pointer text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                            >
                              编辑
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(room)}
                              disabled={loading}
                              className="cursor-pointer text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                              删除
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "编辑房间" : "新增房间"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="room-name">
                房间名称 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="room-name"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="例如：主卧、客厅、卫生间"
                required
                autoFocus
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="room-notes">备注</Label>
              <Textarea
                id="room-notes"
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="可选，如面积、朝向等"
                rows={3}
                disabled={loading}
              />
            </div>
            <DialogFooter className="border-0 bg-transparent p-0 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => closeDialog(false)}
                disabled={loading}
                className="cursor-pointer"
              >
                取消
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="cursor-pointer bg-teal-600 hover:bg-teal-700"
              >
                {loading ? "提交中..." : editing ? "保存" : "确定"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
