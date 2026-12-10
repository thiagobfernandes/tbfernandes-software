"use client";

import { useState } from "react";
import {
  ChevronLeft,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/shared/confirm-delete";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Project } from "@/features/projects/types/project";
import { SprintFormDialog } from "@/features/tasks/components/sprint-form-dialog";
import {
  NO_PROJECT,
  NO_SPRINT,
  type TaskScope,
} from "@/features/tasks/lib/task-scope";
import { sprintPhase, type Sprint } from "@/features/tasks/types/sprint";
import { addDays } from "@/lib/dates";
import { projectColorClasses } from "@/lib/project-colors";
import { workActions } from "@/lib/sample-data/store";
import { cn } from "@/lib/utils";

const ALL_SPRINTS = "all";

type TaskScopeControlsProps = {
  scope: TaskScope;
  projects: Project[];
  sprints: Sprint[];
  today: string;
  onChange: (scope: TaskScope) => void;
  className?: string;
};

export function TaskScopeControls({
  scope,
  projects,
  sprints,
  today,
  onChange,
  className,
}: TaskScopeControlsProps) {
  const [dialog, setDialog] = useState<"new" | "edit">();
  const [confirming, setConfirming] = useState(false);
  const projectId = scope.projectId;
  const sprint = sprints.find((item) => item.id === scope.sprintId);
  const hasProject = Boolean(projectId) && projectId !== NO_PROJECT;
  const lastEnd = sprints.at(-1)?.endDate;
  const nextStart = lastEnd && lastEnd >= today ? addDays(lastEnd, 1) : today;

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Trocar de projeto"
        title="Trocar de projeto"
        onClick={() => onChange({})}
        className="text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft />
      </Button>
      <Select
        value={projectId}
        onValueChange={(value) => onChange({ projectId: value })}
      >
        <SelectTrigger
          size="sm"
          aria-label="Projeto"
          className="h-8 min-w-0 flex-1 border-transparent bg-muted/50 shadow-none @[56rem]/tasks:max-w-56 @[56rem]/tasks:flex-initial"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  projectColorClasses[project.color].bg,
                )}
              />
              {project.name}
            </SelectItem>
          ))}
          <SelectItem value={NO_PROJECT}>Sem projeto</SelectItem>
        </SelectContent>
      </Select>
      {hasProject && (
        <>
          <Select
            value={scope.sprintId ?? ALL_SPRINTS}
            onValueChange={(value) =>
              onChange({
                projectId,
                sprintId: value === ALL_SPRINTS ? undefined : value,
              })
            }
          >
            <SelectTrigger
              size="sm"
              aria-label="Sprint"
              className="h-8 min-w-0 flex-1 border-transparent bg-muted/50 shadow-none @[56rem]/tasks:max-w-52 @[56rem]/tasks:flex-initial"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SPRINTS}>Todas as sprints</SelectItem>
              {sprints.map((item) => (
                <SelectItem
                  key={item.id}
                  value={item.id}
                  className={cn(
                    sprintPhase(item, today) === "closed" &&
                      "text-muted-foreground",
                  )}
                >
                  {item.name}
                </SelectItem>
              ))}
              <SelectItem value={NO_SPRINT}>Sem sprint (backlog)</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Ações da sprint"
                className="text-muted-foreground hover:text-foreground"
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => setDialog("new")}>
                <Plus /> Nova sprint
              </DropdownMenuItem>
              {sprint && (
                <>
                  <DropdownMenuItem onSelect={() => setDialog("edit")}>
                    <Pencil /> Editar sprint
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setConfirming(true)}
                  >
                    <Trash2 /> Excluir sprint
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <SprintFormDialog
            key={dialog === "edit" ? sprint?.id : "new"}
            projectId={projectId!}
            sprint={dialog === "edit" ? sprint : undefined}
            defaultStartDate={nextStart}
            open={Boolean(dialog)}
            onOpenChange={(open) => !open && setDialog(undefined)}
            onSaved={(saved) => onChange({ projectId, sprintId: saved.id })}
          />
          {sprint && (
            <ConfirmDelete
              noun="sprint"
              name={sprint.name}
              consequence="As tarefas continuam no projeto, sem sprint."
              open={confirming}
              onOpenChange={setConfirming}
              onConfirm={() => {
                workActions.deleteSprint(sprint.id);
                onChange({ projectId });
                toast.success("Sprint excluída", { description: sprint.name });
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
