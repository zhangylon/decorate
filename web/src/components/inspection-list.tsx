"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INSPECTION_STATUS_LABELS } from "@/lib/templates/inspection-template";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Inspection = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  phase: { name: string } | null;
  items: Array<{ id: string; passed: boolean | null }>;
  issues: Array<{ id: string }>;
};

export function InspectionList({
  inspections,
  canEdit,
}: {
  inspections: Inspection[];
  canEdit: boolean;
}) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">节点验收</h2>
          <p className="text-slate-600">按工序 checklist 逐项验收并记录问题</p>
        </div>
        <Link
          href="/app/phases"
          className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer")}
        >
          工序排期
        </Link>
      </div>

      {inspections.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="space-y-4 py-10 text-center">
            <p className="text-slate-500">还没有验收记录</p>
            {canEdit && (
              <p className="text-sm text-slate-500">
                请先在「工序」页为某工序创建验收单
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {inspections.map((inspection) => {
            const total = inspection.items.length;
            const checked = inspection.items.filter((i) => i.passed !== null).length;
            const progress = total > 0 ? Math.round((checked / total) * 100) : 0;

            return (
              <Card key={inspection.id} className="border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-lg text-slate-900">
                      {inspection.title}
                    </CardTitle>
                    <Badge
                      className={
                        inspection.status === "passed"
                          ? "bg-teal-600 text-white"
                          : inspection.status === "failed"
                            ? "bg-red-500 text-white"
                            : "bg-slate-100 text-slate-700"
                      }
                    >
                      {INSPECTION_STATUS_LABELS[inspection.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm text-slate-600">
                    {inspection.phase?.name && (
                      <span className="mr-3">工序：{inspection.phase.name}</span>
                    )}
                    <span>进度 {progress}%</span>
                    {inspection.issues.length > 0 && (
                      <span className="ml-3 text-amber-600">
                        {inspection.issues.length} 个待整改
                      </span>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/app/inspections/${inspection.id}`)}
                    className="cursor-pointer"
                  >
                    查看详情
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
