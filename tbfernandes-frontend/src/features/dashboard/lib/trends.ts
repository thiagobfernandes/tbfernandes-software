import type { AppData } from "@/lib/sample-data/store";
import { addDays, toDay } from "@/lib/dates";
import { addMonths } from "@/lib/money";

export type DayPoint = { day: string; value: number };

/** The last `days` days ending today, oldest first. */
export function lastDays(today: string, days: number) {
  return Array.from({ length: days }, (_, index) =>
    addDays(today, index - (days - 1)),
  );
}

/** Hours logged per day (finished entries, by the day they started). */
export function hoursPerDay(
  data: AppData,
  today: string,
  days = 14,
): DayPoint[] {
  const totals = new Map<string, number>();
  for (const entry of data.timeEntries) {
    if (!entry.endedAt) continue;
    const day = toDay(new Date(entry.startedAt));
    const hours =
      (new Date(entry.endedAt).getTime() -
        new Date(entry.startedAt).getTime()) /
      3_600_000;
    totals.set(day, (totals.get(day) ?? 0) + Math.max(0, hours));
  }
  return lastDays(today, days).map((day) => ({
    day,
    value: Math.round((totals.get(day) ?? 0) * 10) / 10,
  }));
}

/** Tasks completed per day, from their completion date. */
export function completedPerDay(
  data: AppData,
  today: string,
  days = 14,
): DayPoint[] {
  const totals = new Map<string, number>();
  for (const task of data.tasks) {
    if (task.status !== "done" || !task.completedAt) continue;
    const day = task.completedAt.slice(0, 10);
    totals.set(day, (totals.get(day) ?? 0) + 1);
  }
  return lastDays(today, days).map((day) => ({
    day,
    value: totals.get(day) ?? 0,
  }));
}

/** Open tasks due on each of the next `days` days, today first. */
export function dueAhead(data: AppData, today: string, days = 14): number[] {
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index);
    return data.tasks.filter(
      (task) =>
        task.status !== "done" &&
        task.status !== "canceled" &&
        task.dueDate === day,
    ).length;
  });
}

export type MonthPoint = {
  month: string;
  income: number;
  expense: number;
  net: number;
};

/** Income, expenses and net per month for the last `months` months. */
export function moneyPerMonth(
  data: AppData,
  today: string,
  months = 6,
): MonthPoint[] {
  const current = today.slice(0, 7);
  return Array.from({ length: months }, (_, index) => {
    const month = addMonths(current, index - (months - 1));
    let income = 0;
    let expense = 0;
    for (const entry of data.financeEntries) {
      if (!entry.date.startsWith(month)) continue;
      if (entry.kind === "income") income += entry.amount;
      else expense += entry.amount;
    }
    return { month, income, expense, net: income - expense };
  });
}

/** Hours per project in the last `days` days (entries without a project grouped). */
export function hoursPerProject(data: AppData, today: string, days = 7) {
  const since = addDays(today, -(days - 1));
  const totals = new Map<string, number>();
  for (const entry of data.timeEntries) {
    if (!entry.endedAt || toDay(new Date(entry.startedAt)) < since) continue;
    const hours =
      (new Date(entry.endedAt).getTime() -
        new Date(entry.startedAt).getTime()) /
      3_600_000;
    const key = entry.projectId ?? "";
    totals.set(key, (totals.get(key) ?? 0) + Math.max(0, hours));
  }
  return [...totals.entries()]
    .map(([projectId, hours]) => ({
      project: data.projects.find((project) => project.id === projectId),
      hours: Math.round(hours * 10) / 10,
    }))
    .filter((row) => row.hours > 0)
    .sort((a, b) => b.hours - a.hours);
}

export type WeekPoint = { week: string; value: number };

function mondayOf(day: string) {
  const weekday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

/** Monday of each of the last `weeks` weeks, the current one last. */
export function lastWeeks(today: string, weeks: number) {
  const current = mondayOf(today);
  return Array.from({ length: weeks }, (_, index) =>
    addDays(current, (index - (weeks - 1)) * 7),
  );
}

function perWeek(
  today: string,
  weeks: number,
  entries: { day: string; value: number }[],
): WeekPoint[] {
  const starts = lastWeeks(today, weeks);
  const totals = new Map<string, number>();
  for (const entry of entries) {
    const week = mondayOf(entry.day);
    totals.set(week, (totals.get(week) ?? 0) + entry.value);
  }
  return starts.map((week) => ({
    week,
    value: Math.round((totals.get(week) ?? 0) * 10) / 10,
  }));
}

/** Tasks completed per week, from their completion date. */
export function completedPerWeek(
  data: AppData,
  today: string,
  weeks = 8,
): WeekPoint[] {
  return perWeek(
    today,
    weeks,
    data.tasks
      .filter((task) => task.status === "done" && task.completedAt)
      .map((task) => ({ day: task.completedAt!.slice(0, 10), value: 1 })),
  );
}

/** Hours logged per week (finished entries, by the day they started). */
export function hoursPerWeek(
  data: AppData,
  today: string,
  weeks = 8,
): WeekPoint[] {
  return perWeek(
    today,
    weeks,
    data.timeEntries
      .filter((entry) => entry.endedAt)
      .map((entry) => ({
        day: toDay(new Date(entry.startedAt)),
        value: Math.max(
          0,
          (new Date(entry.endedAt!).getTime() -
            new Date(entry.startedAt).getTime()) /
            3_600_000,
        ),
      })),
  );
}
