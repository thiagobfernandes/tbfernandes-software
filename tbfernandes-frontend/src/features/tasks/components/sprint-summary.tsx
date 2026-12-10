import { ProgressBar } from "@/components/shared/progress-bar";
import {
  sprintPhase,
  sprintPhaseLabels,
  type Sprint,
} from "@/features/tasks/types/sprint";
import type { Task } from "@/features/tasks/types/task";
import { daysBetween, formatShort } from "@/lib/dates";
import { cn } from "@/lib/utils";

function remaining(sprint: Sprint, today: string) {
  const phase = sprintPhase(sprint, today);
  if (phase === "planned") {
    const days = daysBetween(today, sprint.startDate);
    return days === 1 ? "começa amanhã" : `começa em ${days} dias`;
  }
  if (phase === "closed") return "encerrada";
  const days = daysBetween(today, sprint.endDate);
  if (days === 0) return "termina hoje";
  return days === 1 ? "falta 1 dia" : `faltam ${days} dias`;
}

export function SprintSummary({
  sprint,
  tasks,
  today,
}: {
  sprint: Sprint;
  tasks: Task[];
  today: string;
}) {
  const counted = tasks.filter((task) => task.status !== "canceled");
  const done = counted.filter((task) => task.status === "done").length;
  const late = sprintPhase(sprint, today) === "closed" && done < counted.length;
  const phase = sprintPhase(sprint, today);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2 text-xs">
      <span
        className={cn(
          "rounded-full px-2 py-0.5 font-medium",
          phase === "active"
            ? "bg-primary/15 text-primary"
            : "bg-muted text-muted-foreground",
        )}
      >
        {sprintPhaseLabels[phase]}
      </span>
      <span className="text-muted-foreground tabular-nums">
        {formatShort(sprint.startDate)} – {formatShort(sprint.endDate)} ·{" "}
        <span className={cn(late && "text-destructive")}>
          {remaining(sprint, today)}
        </span>
      </span>
      {sprint.goal && (
        <span className="min-w-0 flex-1 basis-60 truncate" title={sprint.goal}>
          <span className="text-muted-foreground">Objetivo: </span>
          {sprint.goal}
        </span>
      )}
      <span className="ml-auto flex items-center gap-2">
        <ProgressBar
          value={counted.length ? (done / counted.length) * 100 : 0}
          label={`Tarefas concluídas em ${sprint.name}`}
          className="w-24"
        />
        <span className="tabular-nums">
          {done}/{counted.length}
        </span>
      </span>
    </div>
  );
}
