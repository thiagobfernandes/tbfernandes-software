"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { ColumnChart, LineChart } from "@/components/shared/charts";
import {
  completedPerWeek,
  hoursPerDay,
  hoursPerWeek,
} from "@/features/dashboard/lib/trends";
import { type TaskStatus, taskStatusLabels } from "@/features/tasks/types/task";
import { addDays, formatShort } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { type WidgetComponent, isOpen } from "./widget-parts";

const weekLabel = (week: string) => `${week.slice(8)}/${week.slice(5, 7)}`;
const weekRange = (week: string) =>
  `Semana de ${formatShort(week)} a ${formatShort(addDays(week, 6))}`;
const hours = (value: number) =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;

export function Delta({
  current,
  previous,
  format = String,
  period = "semana passada",
}: {
  current: number;
  previous: number;
  format?: (value: number) => string;
  period?: string;
}) {
  const diff = Math.round((current - previous) * 10) / 10;
  if (diff === 0)
    return <span className="text-muted-foreground">Igual à {period}</span>;
  return (
    <span className="text-muted-foreground">
      <span className={diff > 0 ? "text-success" : "text-destructive"}>
        {diff > 0 ? "▲" : "▼"} {format(Math.abs(diff))}
      </span>{" "}
      vs. {period}
    </span>
  );
}

function Headline({
  value,
  unit,
  children,
}: {
  value: React.ReactNode;
  unit: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex items-baseline gap-1.5">
        <span className="text-3xl leading-none font-semibold tracking-tight">
          {value}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
      {children && <p className="text-xs">{children}</p>}
    </div>
  );
}

export const ThroughputWidget: WidgetComponent = ({ data, today }) => {
  const weeks = completedPerWeek(data, today, 8);
  const current = weeks.at(-1)!.value;
  const previous = weeks.at(-2)!.value;
  const average =
    weeks.slice(0, -1).reduce((sum, point) => sum + point.value, 0) /
    (weeks.length - 1);
  return (
    <div className="flex h-full flex-col gap-3">
      <Headline value={current} unit="concluídas nesta semana">
        <Delta current={current} previous={previous} />
      </Headline>
      <div className="mt-auto">
        <ColumnChart
          ariaLabel={`Tarefas concluídas por semana nas últimas 8 semanas: ${weeks.map((point) => point.value).join(", ")}`}
          values={weeks.map((point) => point.value)}
          labels={weeks.map((point) => weekLabel(point.week))}
          tooltips={weeks.map(
            (point) =>
              `${weekRange(point.week)}: ${point.value} ${point.value === 1 ? "concluída" : "concluídas"}`,
          )}
        />
        <p className="mt-1 text-[11px] text-muted-foreground">
          Média de{" "}
          {average.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por
          semana nas 7 anteriores
        </p>
      </div>
    </div>
  );
};

const openStatuses: TaskStatus[] = [
  "in_progress",
  "todo",
  "blocked",
  "backlog",
];
const statusSwatch: Partial<Record<TaskStatus, string>> = {
  in_progress: "bg-primary",
  todo: "bg-sky-400",
  blocked: "bg-destructive",
  backlog: "bg-muted-foreground/40",
};

export const TaskStatusWidget: WidgetComponent = ({ data, today }) => {
  const open = data.tasks.filter(isOpen);
  const parts = openStatuses
    .map((status) => ({
      status,
      count: open.filter((task) => task.status === status).length,
    }))
    .filter((part) => part.count > 0);
  const overdue = open.filter((task) => task.dueDate && task.dueDate < today);
  const overdueBlocked = overdue.filter((task) => task.status === "blocked");
  const doneRecently = data.tasks.filter(
    (task) =>
      task.status === "done" &&
      task.completedAt &&
      task.completedAt.slice(0, 10) > addDays(today, -30),
  ).length;

  if (open.length === 0)
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhuma tarefa aberta.
      </p>
    );
  return (
    <div className="flex h-full flex-col gap-3">
      <Headline value={open.length} unit="tarefas abertas">
        {overdue.length > 0 ? (
          <span className="flex items-center gap-1 text-destructive">
            <AlertTriangle aria-hidden className="size-3" />
            {overdue.length} atrasadas
            {overdueBlocked.length === overdue.length
              ? ", todas bloqueadas"
              : overdueBlocked.length > 0
                ? `, ${overdueBlocked.length} bloqueadas`
                : ""}
          </span>
        ) : (
          <span className="text-muted-foreground">Nada atrasado</span>
        )}
      </Headline>
      <div
        role="img"
        aria-label={`Tarefas abertas por situação: ${parts.map((part) => `${taskStatusLabels[part.status]} ${part.count}`).join(", ")}`}
        className="flex h-2.5 gap-0.5"
      >
        {parts.map((part) => (
          <span
            key={part.status}
            className={cn(
              "h-full first:rounded-l-full last:rounded-r-full",
              statusSwatch[part.status],
            )}
            style={{ flexGrow: part.count }}
          />
        ))}
      </div>
      <ul className="flex flex-col">
        {openStatuses.map((status) => {
          const count = open.filter((task) => task.status === status).length;
          return (
            <li key={status}>
              <Link
                href="/tasks"
                className="flex h-9 items-center gap-2.5 rounded-md px-1.5 text-sm outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span
                  aria-hidden
                  className={cn("size-2 rounded-full", statusSwatch[status])}
                />
                <span className="flex-1">{taskStatusLabels[status]}</span>
                <span className="font-medium tabular-nums">{count}</span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                  {Math.round((count / open.length) * 100)}%
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto text-[11px] text-muted-foreground">
        {doneRecently} concluídas nos últimos 30 dias
      </p>
    </div>
  );
};

export const HoursTrendWidget: WidgetComponent = ({ data, today }) => {
  const days = hoursPerDay(data, today, 14);
  const weeks = hoursPerWeek(data, today, 2);
  const current = weeks[1].value;
  const previous = weeks[0].value;
  const total = days.reduce((sum, point) => sum + point.value, 0);
  return (
    <div className="flex h-full flex-col gap-3">
      <Headline value={hours(current).replace(" h", "")} unit="h nesta semana">
        <Delta current={current} previous={previous} format={hours} />
      </Headline>
      <div className="mt-auto">
        <LineChart
          height={250}
          ariaLabel={`Horas apontadas por dia nos últimos 14 dias: ${days.map((point) => point.value).join(", ")}`}
          labels={days.map((point) => formatShort(point.day))}
          series={[
            {
              label: "Horas",
              values: days.map((point) => point.value),
              tone: "stroke-primary fill-primary",
              area: true,
              format: hours,
            },
          ]}
        />
        <p className="mt-1 text-[11px] text-muted-foreground">
          {hours(total)} nos últimos 14 dias
        </p>
      </div>
    </div>
  );
};
