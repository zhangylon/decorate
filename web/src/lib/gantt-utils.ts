export type GanttPhase = {
  id: string;
  name: string;
  sortOrder: number;
  plannedStart: string | null;
  plannedEnd: string | null;
  status: string;
};

export type GanttRange = {
  start: Date;
  end: Date;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DURATION_DAYS = 7;
const RANGE_PADDING_DAYS = 3;

function parseDate(value: string | null) {
  if (!value) return null;
  return new Date(value);
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function getPhaseEnd(phase: GanttPhase) {
  const start = parseDate(phase.plannedStart);
  if (!start) return null;
  const end = parseDate(phase.plannedEnd);
  return end && end >= start ? end : addDays(start, DEFAULT_DURATION_DAYS);
}

export function getScheduledPhases(phases: GanttPhase[]) {
  return phases.filter((phase) => phase.plannedStart);
}

export function computeGanttRange(phases: GanttPhase[]): GanttRange | null {
  const scheduled = getScheduledPhases(phases);
  if (scheduled.length === 0) return null;

  let min = Infinity;
  let max = -Infinity;

  for (const phase of scheduled) {
    const start = parseDate(phase.plannedStart)!;
    const end = getPhaseEnd(phase)!;
    min = Math.min(min, start.getTime());
    max = Math.max(max, end.getTime());
  }

  return {
    start: startOfDay(addDays(new Date(min), -RANGE_PADDING_DAYS)),
    end: startOfDay(addDays(new Date(max), RANGE_PADDING_DAYS + 1)),
  };
}

export function getBarStyle(phase: GanttPhase, range: GanttRange) {
  const start = parseDate(phase.plannedStart);
  if (!start) return null;

  const end = getPhaseEnd(phase)!;
  const totalMs = range.end.getTime() - range.start.getTime();
  if (totalMs <= 0) return null;

  const barStart = Math.max(start.getTime(), range.start.getTime());
  const barEnd = Math.min(end.getTime(), range.end.getTime());
  if (barEnd <= barStart) return null;

  const left = ((barStart - range.start.getTime()) / totalMs) * 100;
  const width = ((barEnd - barStart) / totalMs) * 100;

  return {
    left: Math.max(0, left),
    width: Math.max(1.5, width),
  };
}

export type TimelineTick = {
  date: Date;
  label: string;
  offset: number;
};

export function generateTimelineTicks(range: GanttRange): TimelineTick[] {
  const totalMs = range.end.getTime() - range.start.getTime();
  const totalDays = totalMs / DAY_MS;
  const stepDays = totalDays > 90 ? 14 : totalDays > 45 ? 7 : totalDays > 14 ? 3 : 1;

  const ticks: TimelineTick[] = [];
  let cursor = startOfDay(range.start);

  while (cursor.getTime() < range.end.getTime()) {
    const offset =
      ((cursor.getTime() - range.start.getTime()) / totalMs) * 100;
    ticks.push({
      date: new Date(cursor),
      label: cursor.toLocaleDateString("zh-CN", {
        month: "short",
        day: "numeric",
      }),
      offset,
    });
    cursor = addDays(cursor, stepDays);
  }

  return ticks;
}

export function getTodayOffset(range: GanttRange) {
  const today = startOfDay(new Date());
  const totalMs = range.end.getTime() - range.start.getTime();
  if (today < range.start || today > range.end) return null;
  return ((today.getTime() - range.start.getTime()) / totalMs) * 100;
}

export function formatDateRange(start: string | null, end: string | null) {
  if (!start) return "未排期";
  const startLabel = new Date(start).toLocaleDateString("zh-CN");
  if (!end) return `${startLabel} 起`;
  const endLabel = new Date(end).toLocaleDateString("zh-CN");
  return `${startLabel} ~ ${endLabel}`;
}
