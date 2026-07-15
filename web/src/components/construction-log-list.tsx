"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Phase = { id: string; name: string };

type Log = {
  id: string;
  logDate: string;
  title: string | null;
  content: string;
  workers: string | null;
  weather: string | null;
  photoUrls: string[];
  phase: { id: string; name: string } | null;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function ConstructionLogList({
  logs,
  phases,
  canEdit,
}: {
  logs: Log[];
  phases: Phase[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [phaseFilter, setPhaseFilter] = useState("all");

  const filtered = useMemo(() => {
    if (phaseFilter === "all") return logs;
    return logs.filter((log) => log.phase?.id === phaseFilter);
  }, [logs, phaseFilter]);

  async function handleDelete(id: string) {
    if (!confirm("确定删除这条施工日志？")) return;
    const res = await fetch(`/api/construction-logs/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("删除失败");
      return;
    }
    toast.success("已删除");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">施工日志</h2>
          <p className="text-slate-600">按日记录施工进展与现场情况</p>
        </div>
        {canEdit && (
          <Link
            href="/app/logs/new"
            className={cn(
              buttonVariants(),
              "cursor-pointer bg-orange-500 hover:bg-orange-600",
            )}
          >
            写日志
          </Link>
        )}
      </div>

      {phases.length > 0 && (
        <Select value={phaseFilter} onValueChange={(v) => v && setPhaseFilter(v)}>
          <SelectTrigger className="w-full max-w-xs cursor-pointer">
            <SelectValue
              placeholder="筛选工序"
              labels={{
                all: "全部工序",
                ...Object.fromEntries(phases.map((p) => [p.id, p.name])),
              }}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部工序</SelectItem>
            {phases.map((phase) => (
              <SelectItem key={phase.id} value={phase.id}>
                {phase.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {filtered.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-10 text-center text-slate-500">
            还没有施工日志
            {canEdit && "，点击「写日志」开始记录"}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((log) => (
            <Card key={log.id} className="border-slate-200 bg-white shadow-sm">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg text-slate-900">
                      {log.title || formatDate(log.logDate)}
                    </CardTitle>
                    <p className="text-sm text-slate-500">{formatDate(log.logDate)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {log.phase && (
                      <Badge variant="outline">{log.phase.name}</Badge>
                    )}
                    {log.weather && (
                      <Badge variant="outline">{log.weather}</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="whitespace-pre-wrap text-sm text-slate-700">{log.content}</p>
                {log.workers && (
                  <p className="text-sm text-slate-500">施工：{log.workers}</p>
                )}
                {log.photoUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {log.photoUrls.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={url}
                        src={url}
                        alt="现场照片"
                        className="h-24 w-24 rounded-lg object-cover"
                      />
                    ))}
                  </div>
                )}
                {canEdit && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/app/logs/${log.id}/edit`)}
                      className="cursor-pointer"
                    >
                      编辑
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(log.id)}
                      className="cursor-pointer text-red-600 hover:text-red-700"
                    >
                      删除
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
