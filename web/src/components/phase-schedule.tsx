"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PROCUREMENT_STATUS_LABELS } from "@/lib/templates/procurement-template";
import {
  INSPECTION_STATUS_LABELS,
  PHASE_STATUS_LABELS,
} from "@/lib/templates/inspection-template";

type Phase = {
  id: string;
  name: string;
  sortOrder: number;
  plannedStart: string | null;
  plannedEnd: string | null;
  status: string;
  notes: string | null;
  inspections: Array<{ id: string; title: string; status: string }>;
};

type ProcurementItem = {
  id: string;
  name: string;
  phase: string | null;
  status: string;
};

function toDateInput(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function dateToIso(date: string) {
  if (!date) return null;
  return new Date(`${date}T00:00:00`).toISOString();
}

export function PhaseSchedule({
  phases: initialPhases,
  procurementItems,
  canEdit,
}: {
  phases: Phase[];
  procurementItems: ProcurementItem[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [phases, setPhases] = useState(initialPhases);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function savePhase(phase: Phase) {
    setSavingId(phase.id);
    try {
      const res = await fetch("/api/phases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: phase.id,
          plannedStart: phase.plannedStart,
          plannedEnd: phase.plannedEnd,
          status: phase.status,
          notes: phase.notes,
        }),
      });
      if (!res.ok) throw new Error("保存失败");
      toast.success(`${phase.name} 已更新`);
      router.refresh();
    } catch {
      toast.error("保存失败");
    } finally {
      setSavingId(null);
    }
  }

  async function createInspection(phase: Phase) {
    const res = await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phaseName: phase.name, phaseId: phase.id }),
    });
    if (!res.ok) {
      const data = await res.json();
      toast.error(data.error ?? "创建失败");
      return;
    }
    const inspection = await res.json();
    toast.success("验收单已创建");
    router.push(`/app/inspections/${inspection.id}`);
  }

  function updatePhase(id: string, patch: Partial<Phase>) {
    setPhases((prev) =>
      prev.map((phase) => (phase.id === id ? { ...phase, ...patch } : phase)),
    );
  }

  return (
    <div className="space-y-4">
      {phases.map((phase) => {
        const items = procurementItems.filter((item) => item.phase === phase.name);
        const pending = items.filter((i) => i.status === "pending").length;
        const inspection = phase.inspections[0];

        return (
          <Card key={phase.id} className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg text-slate-900">
                  {phase.sortOrder}. {phase.name}
                </CardTitle>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">
                    {PHASE_STATUS_LABELS[phase.status] ?? phase.status}
                  </Badge>
                  {items.length > 0 && (
                    <Badge variant="outline">{items.length} 项材料</Badge>
                  )}
                  {pending > 0 && (
                    <Badge className="bg-amber-500 text-white">
                      {pending} 待购
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {canEdit ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-2">
                    <Label>计划开始</Label>
                    <Input
                      type="date"
                      value={toDateInput(phase.plannedStart)}
                      onChange={(e) =>
                        updatePhase(phase.id, {
                          plannedStart: dateToIso(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>计划结束</Label>
                    <Input
                      type="date"
                      value={toDateInput(phase.plannedEnd)}
                      onChange={(e) =>
                        updatePhase(phase.id, {
                          plannedEnd: dateToIso(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>状态</Label>
                    <Select
                      value={phase.status}
                      onValueChange={(v) => v && updatePhase(phase.id, { status: v })}
                    >
                      <SelectTrigger className="cursor-pointer">
                        <SelectValue labels={PHASE_STATUS_LABELS} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(PHASE_STATUS_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end gap-2">
                    <Button
                      onClick={() => savePhase(phase)}
                      disabled={savingId === phase.id}
                      className="cursor-pointer bg-teal-600 hover:bg-teal-700"
                    >
                      保存
                    </Button>
                    {!inspection ? (
                      <Button
                        variant="outline"
                        onClick={() => createInspection(phase)}
                        className="cursor-pointer"
                      >
                        创建验收
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() =>
                          router.push(`/app/inspections/${inspection.id}`)
                        }
                        className="cursor-pointer"
                      >
                        去验收
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  {phase.plannedStart
                    ? `${toDateInput(phase.plannedStart)} ~ ${toDateInput(phase.plannedEnd) || "未定"}`
                    : "尚未排期"}
                </p>
              )}

              {items.length > 0 && (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <p className="text-sm font-medium text-slate-700">关联材料</p>
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-slate-900">{item.name}</span>
                      <Badge variant="outline">
                        {PROCUREMENT_STATUS_LABELS[item.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              {inspection && (
                <p className="text-sm text-slate-500">
                  验收：{inspection.title} ·{" "}
                  {INSPECTION_STATUS_LABELS[inspection.status]}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
