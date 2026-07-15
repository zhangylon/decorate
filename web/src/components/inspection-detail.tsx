"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  INSPECTION_STATUS_LABELS,
  ISSUE_STATUS_LABELS,
} from "@/lib/templates/inspection-template";

type InspectionItem = {
  id: string;
  title: string;
  description: string | null;
  passed: boolean | null;
};

type Issue = {
  id: string;
  title: string;
  description: string | null;
  status: string;
};

type Inspection = {
  id: string;
  title: string;
  status: string;
  notes: string | null;
  phase: { name: string } | null;
  items: InspectionItem[];
  issues: Issue[];
};

export function InspectionDetail({
  inspection: initial,
  canEdit,
}: {
  inspection: Inspection;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [inspection, setInspection] = useState(initial);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function markItem(itemId: string, passed: boolean) {
    setLoadingId(itemId);
    try {
      const res = await fetch(
        `/api/inspections/${inspection.id}/items/${itemId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ passed }),
        },
      );
      if (!res.ok) throw new Error("更新失败");

      setInspection((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, passed } : item,
        ),
      }));

      if (passed === false) {
        toast.warning("已记录问题，可在下方整改列表查看");
      } else {
        toast.success("已标记通过");
      }
      router.refresh();
    } catch {
      toast.error("更新失败");
    } finally {
      setLoadingId(null);
    }
  }

  async function resolveIssue(issueId: string) {
    const res = await fetch("/api/issues", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: issueId, status: "resolved" }),
    });
    if (!res.ok) {
      toast.error("更新失败");
      return;
    }
    setInspection((prev) => ({
      ...prev,
      issues: prev.issues.map((issue) =>
        issue.id === issueId ? { ...issue, status: "resolved" } : issue,
      ),
    }));
    toast.success("已标记整改完成");
    router.refresh();
  }

  const openIssues = inspection.issues.filter((i) => i.status === "open");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{inspection.title}</h2>
        <p className="text-slate-600">
          {inspection.phase?.name && `工序：${inspection.phase.name} · `}
          状态：{INSPECTION_STATUS_LABELS[inspection.status]}
        </p>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">验收清单</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {inspection.items.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  {item.description && (
                    <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {item.passed === true && (
                    <Badge className="bg-teal-600 text-white">通过</Badge>
                  )}
                  {item.passed === false && (
                    <Badge className="bg-red-500 text-white">未通过</Badge>
                  )}
                  {item.passed === null && canEdit && (
                    <>
                      <Button
                        size="sm"
                        disabled={loadingId === item.id}
                        onClick={() => markItem(item.id, true)}
                        className="cursor-pointer bg-teal-600 hover:bg-teal-700"
                      >
                        通过
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={loadingId === item.id}
                        onClick={() => markItem(item.id, false)}
                        className="cursor-pointer"
                      >
                        不通过
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {openIssues.length > 0 && (
        <Card className="border-amber-200 bg-amber-50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-amber-900">待整改问题</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {openIssues.map((issue) => (
              <div
                key={issue.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{issue.title}</p>
                  {issue.description && (
                    <p className="text-sm text-slate-600">{issue.description}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    {ISSUE_STATUS_LABELS[issue.status]}
                  </p>
                </div>
                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => resolveIssue(issue.id)}
                    className="cursor-pointer"
                  >
                    标记已整改
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
