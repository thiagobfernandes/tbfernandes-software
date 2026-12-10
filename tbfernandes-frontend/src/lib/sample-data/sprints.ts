import type { Sprint } from "@/features/tasks/types/sprint";

export const sampleSprints: Sprint[] = [
  {
    id: "sp1",
    projectId: "p1",
    name: "Sprint 1 · Alertas",
    goal: "Alertas da telemetria sem ruído",
    startDate: "2026-10-12",
    endDate: "2026-10-23",
  },
  {
    id: "sp2",
    projectId: "p1",
    name: "Sprint 2 · Relatório",
    goal: "Relatório mensal automatizado",
    startDate: "2026-10-26",
    endDate: "2026-11-06",
  },
];
