"use client";

import { PROCUREMENT_STATUS_LABELS } from "@/lib/templates/procurement-template";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ProcurementItem = {
  id: string;
  name: string;
  phase: string | null;
  status: keyof typeof PROCUREMENT_STATUS_LABELS;
  quantity: string | number;
  unit: string;
  estimatedUnitPrice: string | number;
  requiredByDate: string | null;
  budgetCategory: { name: string };
};

const columns = [
  "pending",
  "ordered",
  "in_transit",
  "received",
  "accepted",
] as const;

export function ProcurementBoard({
  items,
  canEdit,
  onStatusChange,
}: {
  items: ProcurementItem[];
  canEdit: boolean;
  onStatusChange: (id: string, status: string) => Promise<void>;
}) {
  const now = Date.now();
  const urgentIds = new Set(
    items
      .filter((item) => {
        if (item.status !== "pending" || !item.requiredByDate) return false;
        const diff = new Date(item.requiredByDate).getTime() - now;
        return diff >= 0 && diff <= 5 * 24 * 60 * 60 * 1000;
      })
      .map((item) => item.id),
  );

  return (
    <div className="grid gap-4 xl:grid-cols-5">
      {columns.map((status) => {
        const columnItems = items.filter((item) => item.status === status);
        return (
          <Card key={status} className="border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {PROCUREMENT_STATUS_LABELS[status]}
                <span className="ml-2 text-slate-400">{columnItems.length}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {columnItems.length === 0 ? (
                <p className="text-sm text-slate-400">暂无项目</p>
              ) : (
                columnItems.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-lg border border-slate-200 p-3 transition-colors duration-200",
                      urgentIds.has(item.id) && "border-amber-400 bg-amber-50",
                    )}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">
                          {item.phase ?? "未分工序"} · {item.budgetCategory.name}
                        </p>
                      </div>
                      {urgentIds.has(item.id) && (
                        <Badge className="bg-amber-500 text-white">待购</Badge>
                      )}
                    </div>
                    <p className="mb-3 text-sm text-slate-600">
                      {item.quantity}
                      {item.unit} × ¥{Number(item.estimatedUnitPrice).toLocaleString("zh-CN")}
                    </p>
                    {canEdit && (
                      <Select
                        value={item.status}
                        onValueChange={(value) => {
                          if (value) onStatusChange(item.id, value);
                        }}
                      >
                        <SelectTrigger className="h-9 cursor-pointer">
                          <SelectValue labels={PROCUREMENT_STATUS_LABELS} />
                        </SelectTrigger>
                        <SelectContent>
                          {columns.map((option) => (
                            <SelectItem key={option} value={option}>
                              {PROCUREMENT_STATUS_LABELS[option]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
