"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Expense = {
  id: string;
  amount: number;
  note: string | null;
  receiptUrl: string | null;
  recordedAt: string;
  budgetCategory: { id: string; name: string };
  procurementItem: { name: string } | null;
  room: { id: string; name: string } | null;
};

type Category = { id: string; name: string };

export function ExpensesList({
  expenses,
  categories,
}: {
  expenses: Expense[];
  categories: Category[];
}) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return expenses;
    return expenses.filter((e) => e.budgetCategory.id === categoryFilter);
  }, [expenses, categoryFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">支出记录</h2>
          <p className="text-slate-600">
            共 {filtered.length} 笔
            {categoryFilter !== "all" ? "（已筛选）" : ""}
          </p>
        </div>
        <Link
          href="/app/expenses/new"
          className={cn(
            buttonVariants(),
            "cursor-pointer bg-orange-500 hover:bg-orange-600",
          )}
        >
          记一笔
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-600">按分类筛选</span>
        <Select
          value={categoryFilter}
          onValueChange={(v) => v && setCategoryFilter(v)}
        >
          <SelectTrigger className="w-[200px] cursor-pointer">
            <SelectValue
              labels={{
                all: "全部分类",
                ...Object.fromEntries(categories.map((c) => [c.id, c.name])),
              }}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分类</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">支出列表</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-slate-500">还没有支出记录</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="px-3 py-2">日期</th>
                    <th className="px-3 py-2">分类</th>
                    <th className="px-3 py-2">房间</th>
                    <th className="px-3 py-2">金额</th>
                    <th className="px-3 py-2">备注</th>
                    <th className="px-3 py-2">采购项</th>
                    <th className="px-3 py-2">小票</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((expense) => (
                    <tr key={expense.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">
                        {new Date(expense.recordedAt).toLocaleDateString("zh-CN")}
                      </td>
                      <td className="px-3 py-3">{expense.budgetCategory.name}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {expense.room?.name ?? "-"}
                      </td>
                      <td className="px-3 py-3 font-semibold text-teal-700">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {expense.note ?? "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {expense.procurementItem?.name ?? "-"}
                      </td>
                      <td className="px-3 py-3">
                        {expense.receiptUrl ? (
                          <a
                            href={expense.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={expense.receiptUrl}
                              alt="小票"
                              className="h-10 w-10 rounded object-cover ring-1 ring-slate-200"
                            />
                          </a>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
