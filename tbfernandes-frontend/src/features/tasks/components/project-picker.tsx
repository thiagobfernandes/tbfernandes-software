"use client";

import { FolderKanban, Inbox } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { ProgressBar } from "@/components/shared/progress-bar";
import type { Project } from "@/features/projects/types/project";
import { projectStatusLabels } from "@/features/projects/types/project";
import { NO_PROJECT } from "@/features/tasks/lib/task-scope";
import {
  currentSprint,
  sprintsOfProject,
  type Sprint,
} from "@/features/tasks/types/sprint";
import type { Task } from "@/features/tasks/types/task";
import { projectColorClasses } from "@/lib/project-colors";
import { cn } from "@/lib/utils";

type ProjectPickerProps = {
  projects: Project[];
  tasks: Task[];
  sprints: Sprint[];
  today: string;
  onPick: (projectId: string) => void;
};

const statusOrder: Record<Project["status"], number> = {
  active: 0,
  planned: 1,
  paused: 2,
  completed: 3,
};

export function ProjectPicker({
  projects,
  tasks,
  sprints,
  today,
  onPick,
}: ProjectPickerProps) {
  const counts = new Map<string, { open: number; done: number }>();
  for (const task of tasks) {
    const key = task.projectId ?? NO_PROJECT;
    const count = counts.get(key) ?? { open: 0, done: 0 };
    if (task.status === "done") count.done += 1;
    else if (task.status !== "canceled") count.open += 1;
    counts.set(key, count);
  }
  const ordered = [...projects].sort(
    (left, right) =>
      statusOrder[left.status] - statusOrder[right.status] ||
      left.name.localeCompare(right.name, "pt-BR"),
  );
  const loose = counts.get(NO_PROJECT);

  if (projects.length === 0 && !loose)
    return (
      <div className="p-4">
        <EmptyState
          icon={FolderKanban}
          title="Nenhum projeto ainda"
          description="Crie um projeto para organizar as tarefas em sprints."
        />
      </div>
    );

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Escolha um projeto</h2>
        <p className="text-sm text-muted-foreground">
          O quadro mostra as tarefas de um projeto por vez, separadas por
          sprint.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ordered.map((project) => {
          const count = counts.get(project.id) ?? { open: 0, done: 0 };
          const total = count.open + count.done;
          const sprint = currentSprint(
            sprintsOfProject(sprints, project.id),
            today,
          );
          return (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => onPick(project.id)}
                className={cn(
                  "group relative flex h-full w-full flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors outline-none hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  project.status === "completed" && "opacity-70",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-3 left-0 w-0.5 rounded-full",
                    projectColorClasses[project.color].bg,
                  )}
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold group-hover:text-primary">
                    {project.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {projectStatusLabels[project.status]}
                    {sprint ? ` · ${sprint.name}` : ""}
                  </span>
                </div>
                <div className="mt-auto flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted-foreground">
                      {count.open} {count.open === 1 ? "aberta" : "abertas"}
                    </span>
                    <span className="tabular-nums">
                      {count.done}/{total}
                    </span>
                  </div>
                  <ProgressBar
                    value={total ? (count.done / total) * 100 : 0}
                    label={`Tarefas concluídas em ${project.name}`}
                  />
                </div>
              </button>
            </li>
          );
        })}
        {loose && (
          <li>
            <button
              type="button"
              onClick={() => onPick(NO_PROJECT)}
              className="flex h-full w-full items-center gap-3 rounded-lg border border-dashed p-4 text-left text-sm transition-colors outline-none hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Inbox aria-hidden className="size-4 text-muted-foreground" />
              <span className="flex flex-col">
                <span className="font-medium">Sem projeto</span>
                <span className="text-xs text-muted-foreground">
                  {loose.open} {loose.open === 1 ? "aberta" : "abertas"}
                </span>
              </span>
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
