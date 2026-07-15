"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  computeGanttRange,
  formatDateRange,
  generateTimelineTicks,
  getBarStyle,
  getScheduledPhases,
  getTodayOffset,
  type GanttPhase,
} from "@/lib/gantt-utils";
import { PHASE_STATUS_LABELS } from "@/lib/templates/inspection-template";
import { cn } from "@/lib/utils";

const STATUS_BAR_CLASS: Record<string, string> = {
  not_started: "bg-slate-300",
  in_progress: "bg-teal-500",
  completed: "bg-emerald-500",
};

export function PhaseGantt({ phases }: { phases: GanttPhase[] }) {
  const scheduled = getScheduledPhases(phases);
  const unscheduled = phases.filter((phase) => !phase.plannedStart);
  const range = computeGanttRange(phases);
  const ticks = range ? generateTimelineTicks(range) : [];
  const todayOffset = range ? getTodayOffset(range) : null;

  if (!range) {
    return (
      <Card className="border-slate-200 bg-white">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="text-slate-600">还没有工序排期数据</p>
          <p className="text-sm text-slate-500">
            请先在工序页为各工序设置计划开始/结束日期
          </p>
          <Link
            href="/app/phases"
            className={cn(
              buttonVariants(),
              "cursor-pointer bg-teal-600 hover:bg-teal-700",
            )}
          >
            去排期
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 text-sm text-slate-600">
        {Object.entries(PHASE_STATUS_LABELS).map(([key, label]) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className={cn(
                "inline-block h-3 w-6 rounded",
                STATUS_BAR_CLASS[key] ?? "bg-slate-300",
              )}
            />
            <span>{label}</span>
          </div>
        ))}
        {todayOffset !== null && (
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-0.5 bg-orange-500" />
            <span>今天</span>
          </div>
        )}
      </div>

      <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base text-slate-900">
            {range.start.toLocaleDateString("zh-CN")} —{" "}
            {addDaysLabel(range.end, -1)}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <div className="min-w-[720px]">
            <div className="relative border-b border-slate-100 bg-slate-50 px-4 py-3 pl-36">
              {ticks.map((tick) => (
                <span
                  key={tick.date.toISOString()}
                  className="absolute top-3 -translate-x-1/2 text-xs text-slate-500"
                  style={{ left: `calc(9rem + (100% - 9rem) * ${tick.offset / 100})` }}
                >
                  {tick.label}
                </span>
              ))}
            </div>

            <div className="relative">
              {todayOffset !== null && (
                <div
                  className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-orange-500"
                  style={{
                    left: `calc(9rem + (100% - 9rem) * ${todayOffset / 100})`,
                  }}
                />
              )}

              {scheduled.map((phase) => {
                const bar = getBarStyle(phase, range);
                if (!bar) return null;

                return (
                  <div
                    key={phase.id}
                    className="relative flex items-center border-b border-slate-100 px-4 py-4"
                  >
                    <div className="w-32 shrink-0 pr-4">
                      <p className="text-sm font-medium text-slate-900">
                        {phase.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {PHASE_STATUS_LABELS[phase.status]}
                      </p>
                    </div>
                    <div className="relative h-8 flex-1">
                      <div
                        className={cn(
                          "absolute top-1/2 h-6 -translate-y-1/2 rounded-md shadow-sm transition-colors",
                          STATUS_BAR_CLASS[phase.status] ?? "bg-slate-300",
                        )}
                        style={{
                          left: `${bar.left}%`,
                          width: `${bar.width}%`,
                        }}
                        title={formatDateRange(phase.plannedStart, phase.plannedEnd)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {unscheduled.length > 0 && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-slate-900">未排期工序</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {unscheduled.map((phase) => (
              <Badge key={phase.id} variant="outline">
                {phase.sortOrder}. {phase.name}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function addDaysLabel(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next.toLocaleDateString("zh-CN");
}
