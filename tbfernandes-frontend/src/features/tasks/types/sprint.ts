export type SprintPhase = "planned" | "active" | "closed";

export type Sprint = {
  id: string;
  projectId: string;
  name: string;
  goal?: string;
  startDate: string;
  endDate: string;
  phase?: SprintPhase;
};

export const sprintPhaseLabels: Record<SprintPhase, string> = {
  planned: "Planejada",
  active: "Em andamento",
  closed: "Encerrada",
};

export function sprintPhase(sprint: Sprint, today: string): SprintPhase {
  if (today < sprint.startDate) return "planned";
  if (today > sprint.endDate) return "closed";
  return "active";
}

export function sprintsOfProject(sprints: Sprint[], projectId?: string) {
  return sprints
    .filter((sprint) => sprint.projectId === projectId)
    .sort((left, right) => left.startDate.localeCompare(right.startDate));
}

export function currentSprint(sprints: Sprint[], today: string) {
  return (
    sprints.find((sprint) => sprintPhase(sprint, today) === "active") ??
    sprints.find((sprint) => sprintPhase(sprint, today) === "planned")
  );
}
