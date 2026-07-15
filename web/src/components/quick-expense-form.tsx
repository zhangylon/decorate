"use client";

import Link from "next/link";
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
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Category = { id: string; name: string };
type ProcurementOption = { id: string; name: string };
type RoomOption = { id: string; name: string };

export function QuickExpenseForm({
  categories,
  rooms = [],
  procurementItems = [],
}: {
  categories: Category[];
  rooms?: RoomOption[];
  procurementItems?: ProcurementOption[];
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [roomId, setRoomId] = useState<string>("none");
  const [procurementItemId, setProcurementItemId] = useState<string>("none");
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!amount || !categoryId) {
      toast.error("请填写金额并选择分类");
      return;
    }

    setLoading(true);
    try {
      let receiptUrl: string | undefined;
      if (receipt) {
        const formData = new FormData();
        formData.append("file", receipt);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) throw new Error("上传失败");
        const uploadData = await uploadRes.json();
        receiptUrl = uploadData.url;
      }

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          budgetCategoryId: categoryId,
          note: note || undefined,
          receiptUrl,
          roomId: roomId === "none" ? null : roomId,
          procurementItemId:
            procurementItemId === "none" ? undefined : procurementItemId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "保存失败");
      }

      toast.success(`已记录 ¥${Number(amount).toLocaleString("zh-CN")}`);
      setAmount("");
      setNote("");
      setReceipt(null);
      router.refresh();
      router.push("/app");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存失败");
    } finally {
      setLoading(false);
    }
  }

  if (categories.length === 0) {
    return (
      <Card className="mx-auto max-w-xl border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="text-slate-600">还没有预算分类，无法记账</p>
          <Link
            href="/app/budget"
            className={cn(
              buttonVariants(),
              "cursor-pointer bg-teal-600 hover:bg-teal-700",
            )}
          >
            去设置预算
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-xl border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-slate-900">记一笔</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="amount">金额（元）</Label>
            <Input
              id="amount"
              inputMode="decimal"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-14 text-2xl font-semibold"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">预算分类</Label>
            <Select
              value={categoryId}
              onValueChange={(value) => value && setCategoryId(value)}
            >
              <SelectTrigger id="category" className="cursor-pointer">
                <SelectValue
                  placeholder="选择分类"
                  getLabel={(id) =>
                    categories.find((category) => category.id === id)?.name
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {rooms.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="room">关联房间（可选）</Label>
              <Select
                value={roomId}
                onValueChange={(value) => value && setRoomId(value)}
              >
                <SelectTrigger id="room" className="cursor-pointer">
                  <SelectValue
                    placeholder="不关联"
                    labels={{ none: "不关联" }}
                    getLabel={(id) =>
                      rooms.find((room) => room.id === id)?.name
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联</SelectItem>
                  {rooms.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {procurementItems.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="procurement">关联采购项（可选）</Label>
              <Select
                value={procurementItemId}
                onValueChange={(value) => value && setProcurementItemId(value)}
              >
                <SelectTrigger id="procurement" className="cursor-pointer">
                  <SelectValue
                    placeholder="不关联"
                    labels={{ none: "不关联" }}
                    getLabel={(id) =>
                      procurementItems.find((item) => item.id === id)?.name
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联</SelectItem>
                  {procurementItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="note">备注（可选）</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：购买电线管"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="receipt">小票照片（可选）</Label>
            <Input
              id="receipt"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="h-12 w-full cursor-pointer bg-orange-500 text-base font-semibold hover:bg-orange-600"
          >
            {loading ? "保存中..." : "保存支出"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
