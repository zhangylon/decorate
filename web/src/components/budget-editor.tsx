"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

type Category = {
  id: string;
  name: string;
  estimated: number;
  spent: number;
  committed: number;
  remaining: number;
  usagePercent: number;
  minPrice: number | null;
  maxPrice: number | null;
};

export function BudgetEditor({
  categories,
  canEdit,
}: {
  categories: Category[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, string>>(
    Object.fromEntries(categories.map((c) => [c.id, String(c.estimated)])),
  );
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function saveCategory(id: string) {
    setLoadingId(id);
    try {
      const res = await fetch(`/api/budget-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimatedAmount: Number(drafts[id] ?? 0) }),
      });
      if (!res.ok) throw new Error("保存失败");
      toast.success("预算已更新");
      router.refresh();
    } catch {
      toast.error("保存失败");
    } finally {
      setLoadingId(null);
    }
  }

  async function addCategory() {
    if (!newName.trim()) return;
    try {
      const res = await fetch("/api/budget-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          estimatedAmount: Number(newAmount || 0),
        }),
      });
      if (!res.ok) throw new Error("添加失败");
      toast.success("已添加分项");
      setNewName("");
      setNewAmount("");
      router.refresh();
    } catch {
      toast.error("添加失败");
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">预算分项</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {categories.map((category) => (
            <div
              key={category.id}
              className="grid gap-3 rounded-lg border border-slate-200 p-4 md:grid-cols-[1fr_160px_auto]"
            >
              <div>
                <p className="font-medium text-slate-900">{category.name}</p>
                <p className="text-sm text-slate-500">
                  已花 {formatCurrency(category.spent)} · 已承诺{" "}
                  {formatCurrency(category.committed)}
                  {category.minPrice != null && category.maxPrice != null && (
                    <> · 参考 {formatCurrency(category.minPrice)}-{formatCurrency(category.maxPrice)}</>
                  )}
                </p>
              </div>
              {canEdit ? (
                <>
                  <Input
                    type="number"
                    min="0"
                    value={drafts[category.id] ?? "0"}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [category.id]: e.target.value,
                      }))
                    }
                  />
                  <Button
                    onClick={() => saveCategory(category.id)}
                    disabled={loadingId === category.id}
                    className="cursor-pointer bg-teal-600 hover:bg-teal-700"
                  >
                    保存
                  </Button>
                </>
              ) : (
                <p className="font-semibold text-slate-900">
                  {formatCurrency(category.estimated)}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {canEdit && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">新增分项</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-[1fr_160px_auto]">
            <Input
              placeholder="分项名称"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Input
              type="number"
              min="0"
              placeholder="预估金额"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
            />
            <Button
              onClick={addCategory}
              className="cursor-pointer bg-teal-600 hover:bg-teal-700"
            >
              添加
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
