"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PROCUREMENT_PHASES } from "@/lib/templates/procurement-template";

type Category = { id: string; name: string };

export function AddProcurementForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("个");
  const [price, setPrice] = useState("");
  const [phase, setPhase] = useState<string>(PROCUREMENT_PHASES[0]);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [requiredByDate, setRequiredByDate] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !categoryId) return;

    setLoading(true);
    try {
      const res = await fetch("/api/procurement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          quantity: Number(quantity),
          unit,
          estimatedUnitPrice: Number(price || 0),
          phase,
          budgetCategoryId: categoryId,
          requiredByDate: requiredByDate
            ? new Date(requiredByDate).toISOString()
            : undefined,
        }),
      });
      if (!res.ok) throw new Error("添加失败");

      toast.success("采购项已添加");
      setOpen(false);
      setName("");
      setPrice("");
      setRequiredByDate("");
      router.refresh();
    } catch {
      toast.error("添加失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="cursor-pointer bg-teal-600 hover:bg-teal-700">
            添加采购项
          </Button>
        }
      />
      <DialogContent className="max-w-md sm:max-w-md">
        <DialogHeader>
          <DialogTitle>添加采购项</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="proc-name">名称</Label>
            <Input
              id="proc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="proc-qty">数量</Label>
              <Input
                id="proc-qty"
                type="number"
                min="0"
                step="0.001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proc-unit">单位</Label>
              <Input
                id="proc-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="proc-price">预估单价（元）</Label>
            <Input
              id="proc-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="proc-phase">工序</Label>
            <Select value={phase} onValueChange={(v) => v && setPhase(v)}>
              <SelectTrigger id="proc-phase" className="cursor-pointer">
                <SelectValue placeholder="选择工序" />
              </SelectTrigger>
              <SelectContent>
                {PROCUREMENT_PHASES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="proc-category">预算分类</Label>
            <Select
              value={categoryId}
              onValueChange={(v) => v && setCategoryId(v)}
            >
              <SelectTrigger id="proc-category" className="cursor-pointer">
                <SelectValue
                  getLabel={(id) => categories.find((c) => c.id === id)?.name}
                />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="proc-date">需采购日期（可选）</Label>
            <Input
              id="proc-date"
              type="date"
              value={requiredByDate}
              onChange={(e) => setRequiredByDate(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer bg-orange-500 hover:bg-orange-600"
          >
            {loading ? "保存中..." : "保存"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
