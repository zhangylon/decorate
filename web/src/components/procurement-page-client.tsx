"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { AddProcurementForm } from "@/components/add-procurement-form";
import { ProcurementBoard } from "@/components/procurement-board";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ProcurementItem = {
  id: string;
  name: string;
  phase: string | null;
  status: "pending" | "ordered" | "in_transit" | "received" | "accepted";
  quantity: string | number;
  unit: string;
  estimatedUnitPrice: string | number;
  requiredByDate: string | null;
  budgetCategory: { name: string };
};

type Category = { id: string; name: string };

export function ProcurementPageClient({
  items,
  categories,
  canEdit,
}: {
  items: ProcurementItem[];
  categories: Category[];
  canEdit: boolean;
}) {
  const router = useRouter();

  async function handleStatusChange(id: string, status: string) {
    const res = await fetch(`/api/procurement/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("更新失败");
      return;
    }
    toast.success("状态已更新");
    router.refresh();
  }

  async function applyTemplate() {
    const res = await fetch("/api/procurement/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "apply_template" }),
    });
    if (!res.ok) {
      toast.error("应用模板失败");
      return;
    }
    toast.success("已应用内置采购模板");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">采购看板</h2>
          <p className="text-slate-600">跟踪材料采购进度</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && <AddProcurementForm categories={categories} />}
          {canEdit && (
            <Button
              onClick={applyTemplate}
              variant="outline"
              className="cursor-pointer"
            >
              应用内置模板
            </Button>
          )}
          <Link
            href="/api/procurement/import"
            className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer")}
          >
            下载导入模板
          </Link>
          {canEdit && (
            <Link
              href="/app/procurement/import"
              className={cn(
                buttonVariants(),
                "cursor-pointer bg-teal-600 hover:bg-teal-700",
              )}
            >
              导入 Excel
            </Link>
          )}
        </div>
      </div>
      <ProcurementBoard
        items={items}
        canEdit={canEdit}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
