import Link from "next/link";
import {
  ChartGantt,
  ClipboardCheck,
  Layers,
  NotebookPen,
  Package,
  FileImage,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Shortcut = {
  href: string;
  label: string;
  value: number;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
};

export function DashboardShortcuts({
  pendingProcurement,
  pendingInspections,
  openIssues,
  unscheduledPhases,
  drawingCount,
}: {
  pendingProcurement: number;
  pendingInspections: number;
  openIssues: number;
  unscheduledPhases: number;
  drawingCount: number;
}) {
  const shortcuts: Shortcut[] = [
    {
      href: "/app/procurement",
      label: "待购材料",
      value: pendingProcurement,
      hint: "尚未下单",
      icon: Package,
      tone: "text-amber-600",
    },
    {
      href: "/app/inspections",
      label: "待验收",
      value: pendingInspections,
      hint: "未完成验收",
      icon: ClipboardCheck,
      tone: "text-teal-600",
    },
    {
      href: "/app/inspections",
      label: "待整改",
      value: openIssues,
      hint: "验收问题",
      icon: ClipboardCheck,
      tone: "text-red-600",
    },
    {
      href: "/app/phases",
      label: "未排期",
      value: unscheduledPhases,
      hint: "工序待排期",
      icon: Layers,
      tone: "text-slate-600",
    },
    {
      href: "/app/drawings",
      label: "图纸",
      value: drawingCount,
      hint: "已上传",
      icon: FileImage,
      tone: "text-teal-600",
    },
  ];

  const quickLinks = [
    { href: "/app/gantt", label: "甘特图", icon: ChartGantt },
    { href: "/app/logs/new", label: "写日志", icon: NotebookPen },
    { href: "/app/drawings", label: "图纸管理", icon: FileImage },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} href={item.href} className="cursor-pointer">
              <Card className="border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <Icon className={cn("h-5 w-5", item.tone)} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {item.value}
                    </p>
                    <p className="text-sm text-slate-600">{item.label}</p>
                    <p className="text-xs text-slate-400">{item.hint}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-900">快捷入口</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-700"
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
