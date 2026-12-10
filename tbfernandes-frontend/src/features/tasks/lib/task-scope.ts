import type { Task } from "@/features/tasks/types/task";

export const NO_PROJECT = "none";
export const NO_SPRINT = "none";

export type TaskScope = {
  projectId?: string;
  sprintId?: string;
};

export const emptyTaskScope: TaskScope = {};

export function inScope(task: Task, scope: TaskScope) {
  const projectId = task.projectId ?? NO_PROJECT;
  if (projectId !== scope.projectId) return false;
  if (!scope.sprintId) return true;
  return (task.sprintId ?? NO_SPRINT) === scope.sprintId;
}
