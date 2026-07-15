"use client";

import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";
import type { BudgetCategorySummary } from "@/lib/budget-service";

type RoomOption = { id: string; name: string };

type FormState = {
  name: string;
  estimatedAmount: string;
  roomId: string;
  minPrice: string;
  maxPrice: string;
  parentId: string | null;
  plan: string;
  notes: string;
};

const emptyForm: FormState = {
  name: "",
  estimatedAmount: "",
  roomId: "none",
  minPrice: "",
  maxPrice: "",
  parentId: null,
  plan: "",
  notes: "",
};

export function BudgetEditor({
  categories,
  rooms,
  canEdit,
}: {
  categories: BudgetCategorySummary[];
  rooms: RoomOption[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      categories.filter((c) => c.hasChildren).map((c) => [c.id, true]),
    ),
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetCategorySummary | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);

  const roomLabels = {
    none: "不关联房间",
    ...Object.fromEntries(rooms.map((room) => [room.id, room.name])),
  };

  const totalCount = useMemo(() => {
    return categories.reduce(
      (sum, root) => sum + 1 + root.children.length,
      0,
    );
  }, [categories]);

  const isChildForm = Boolean(form.parentId);
  const editingHasChildren = Boolean(editing?.hasChildren);
  const showRoomField = isChildForm || (editing !== null && !editingHasChildren && editing.parentId);

  function toggleExpand(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function openCreateRoot() {
    setEditing(null);
    setForm({ ...emptyForm, parentId: null });
    setDialogOpen(true);
  }

  function openCreateChild(parent: BudgetCategorySummary) {
    setEditing(null);
    setForm({ ...emptyForm, parentId: parent.id });
    setExpanded((prev) => ({ ...prev, [parent.id]: true }));
    setDialogOpen(true);
  }

  function openEdit(category: BudgetCategorySummary) {
    setEditing(category);
    setForm({
      name: category.name,
      estimatedAmount: category.hasChildren
        ? ""
        : String(category.estimated),
      roomId: category.roomId ?? "none",
      minPrice: category.minPrice != null ? String(category.minPrice) : "",
      maxPrice: category.maxPrice != null ? String(category.maxPrice) : "",
      parentId: category.parentId,
      plan: category.plan ?? "",
      notes: category.notes ?? "",
    });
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
      toast.error("请输入分项名称");
      return;
    }

    const estimatedAmount = Number(form.estimatedAmount || 0);
    const editingParentWithChildren = editing?.hasChildren;
    if (
      !editingParentWithChildren &&
      (Number.isNaN(estimatedAmount) || estimatedAmount < 0)
    ) {
      toast.error("预估金额无效");
      return;
    }

    const minPrice =
      form.minPrice.trim() === "" ? null : Number(form.minPrice);
    const maxPrice =
      form.maxPrice.trim() === "" ? null : Number(form.maxPrice);
    if (
      (minPrice != null && Number.isNaN(minPrice)) ||
      (maxPrice != null && Number.isNaN(maxPrice))
    ) {
      toast.error("参考价格无效");
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        minPrice,
        maxPrice,
        plan: form.plan.trim() || null,
        notes: form.notes.trim() || null,
      };

      if (!editingParentWithChildren) {
        payload.estimatedAmount = estimatedAmount;
      }

      if (showRoomField) {
        payload.roomId = form.roomId === "none" ? null : form.roomId;
      } else {
        payload.roomId = null;
      }

      const res = editing
        ? await fetch(`/api/budget-categories/${editing.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/budget-categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...payload,
              estimatedAmount: estimatedAmount,
              parentId: form.parentId,
            }),
          });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? (editing ? "保存失败" : "添加失败"));
      }

      toast.success(editing ? "预算分项已更新" : "预算分项已添加");
      closeDialog(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "操作失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(category: BudgetCategorySummary) {
    const tip = category.hasChildren
      ? `确定删除「${category.name}」及其全部子分项？`
      : `确定删除预算分项「${category.name}」？`;
    if (!confirm(`${tip}若已有支出或采购关联，可能无法删除。`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/budget-categories/${category.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "删除失败，可能仍有关联记录");
      }
      toast.success("预算分项已删除");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除失败");
    } finally {
      setLoading(false);
    }
  }

  function renderRow(
    category: BudgetCategorySummary,
    indexLabel: string,
    depth: number,
  ) {
    const over = category.estimated > 0 && category.usagePercent >= 90;
    const isOpen = expanded[category.id] ?? false;
    const isRoot = depth === 0;

    return (
      <Fragment key={category.id}>
        <tr
          className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80"
        >
          <td className="px-6 py-3.5 text-slate-500">{indexLabel}</td>
          <td className="px-6 py-3.5">
            <div
              className="flex items-center gap-1"
              style={{ paddingLeft: depth * 20 }}
            >
              {category.hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggleExpand(category.id)}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-slate-500 hover:bg-slate-100"
                  aria-label={isOpen ? "收起" : "展开"}
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
              ) : (
                <span className="inline-block w-6" />
              )}
              <span
                className={
                  isRoot
                    ? "font-semibold text-slate-900"
                    : "font-medium text-slate-800"
                }
              >
                {category.name}
              </span>
            </div>
          </td>
          <td className="px-6 py-3.5 text-slate-600">
            {isRoot ? "—" : (category.roomName ?? "—")}
          </td>
          <td className="max-w-[180px] truncate px-6 py-3.5 text-slate-600">
            {category.plan || "—"}
          </td>
          <td className="max-w-[180px] truncate px-6 py-3.5 text-slate-600">
            {category.notes || "—"}
          </td>
          <td className="px-6 py-3.5 text-slate-900">
            {formatCurrency(category.estimated)}
            {category.hasChildren && (
              <span className="ml-1 text-xs text-slate-400">汇总</span>
            )}
          </td>
          <td className="px-6 py-3.5 text-teal-700">
            {formatCurrency(category.spent)}
          </td>
          <td className="px-6 py-3.5 text-amber-600">
            {formatCurrency(category.committed)}
          </td>
          <td
            className={`px-6 py-3.5 font-medium ${
              over ? "text-red-600" : "text-slate-900"
            }`}
          >
            {formatCurrency(category.remaining)}
          </td>
          {canEdit && (
            <td className="px-6 py-3.5">
              <div className="flex flex-wrap items-center justify-end gap-1">
                {isRoot && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openCreateChild(category)}
                    disabled={loading}
                    className="cursor-pointer text-slate-600 hover:bg-slate-100"
                  >
                    子项
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openEdit(category)}
                  disabled={loading}
                  className="cursor-pointer text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                >
                  编辑
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(category)}
                  disabled={loading}
                  className="cursor-pointer text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  删除
                </Button>
              </div>
            </td>
          )}
        </tr>
        {category.hasChildren &&
          isOpen &&
          category.children.map((child, childIndex) =>
            renderRow(child, `${indexLabel}.${childIndex + 1}`, depth + 1),
          )}
      </Fragment>
    );
  }

  const parentName =
    form.parentId &&
    categories.find((c) => c.id === form.parentId)?.name;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">共 {totalCount} 个分项</p>
        {canEdit && (
          <Button
            onClick={openCreateRoot}
            className="cursor-pointer bg-teal-600 hover:bg-teal-700"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            新增分项
          </Button>
        )}
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-0">
          {categories.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-slate-500">暂无预算分项</p>
              {canEdit && (
                <Button
                  onClick={openCreateRoot}
                  variant="outline"
                  className="mt-4 cursor-pointer"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  新增第一个分项
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                    <th className="w-20 px-6 py-3 font-medium">序号</th>
                    <th className="px-6 py-3 font-medium">分项名称</th>
                    <th className="px-6 py-3 font-medium">房间</th>
                    <th className="px-6 py-3 font-medium">方案</th>
                    <th className="px-6 py-3 font-medium">备注</th>
                    <th className="px-6 py-3 font-medium">预估</th>
                    <th className="px-6 py-3 font-medium">已花</th>
                    <th className="px-6 py-3 font-medium">已承诺</th>
                    <th className="px-6 py-3 font-medium">剩余</th>
                    {canEdit && (
                      <th className="w-48 px-6 py-3 text-right font-medium">
                        操作
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category, index) =>
                    renderRow(category, String(index + 1), 0),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent className="max-w-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? "编辑预算分项"
                : isChildForm
                  ? `新增子项${parentName ? ` · ${parentName}` : ""}`
                  : "新增预算分项"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="budget-name">
                分项名称 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="budget-name"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder={
                  isChildForm ? "例如：厨房拆除、客厅拆除" : "例如：拆除清运、水电"
                }
                required
                autoFocus
                disabled={loading}
              />
            </div>

            {!editingHasChildren && (
              <div className="space-y-2">
                <Label htmlFor="budget-amount">预估金额（元）</Label>
                <Input
                  id="budget-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.estimatedAmount}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      estimatedAmount: e.target.value,
                    }))
                  }
                  placeholder="0"
                  disabled={loading}
                />
              </div>
            )}

            {editingHasChildren && (
              <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
                该分项已有子项，预估金额由子项自动汇总，房间请在子项上设置。
              </p>
            )}

            {showRoomField && (
              <div className="space-y-2">
                <Label htmlFor="budget-room">关联房间</Label>
                <Select
                  value={form.roomId}
                  onValueChange={(value) =>
                    value && setForm((prev) => ({ ...prev, roomId: value }))
                  }
                  disabled={loading}
                >
                  <SelectTrigger id="budget-room" className="cursor-pointer">
                    <SelectValue labels={roomLabels} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不关联房间</SelectItem>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {!editingHasChildren && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="budget-min">参考最低价</Label>
                  <Input
                    id="budget-min"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minPrice: e.target.value,
                      }))
                    }
                    placeholder="可选"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="budget-max">参考最高价</Label>
                  <Input
                    id="budget-max"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maxPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxPrice: e.target.value,
                      }))
                    }
                    placeholder="可选"
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="budget-plan">方案</Label>
              <Textarea
                id="budget-plan"
                value={form.plan}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, plan: e.target.value }))
                }
                placeholder="可选，填写施工/材料方案等"
                rows={3}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget-notes">备注</Label>
              <Textarea
                id="budget-notes"
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="可选"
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
