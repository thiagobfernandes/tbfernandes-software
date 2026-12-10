"use client";

// Client-side store behind every screen. With NEXT_PUBLIC_DATA_SOURCE=local
// (default) it simulates the API: starts from the sample data and keeps
// changes in this browser (localStorage). With "api" it starts empty, loads
// from the backend API and sends each change there (lib/api/remote-store).

import { useSyncExternalStore } from "react";

import { connectRemote, remote } from "@/lib/api/remote-store";
import { uuidv7 } from "@/lib/api/uuid";
import { env } from "@/lib/env";

import type { Appointment } from "@/features/calendar/types/appointment";
import type { TimeEntry } from "@/features/time-tracking/types/time-entry";
import type { Routine, RoutineCheck } from "@/features/routines/types/routine";
import type { Sprint } from "@/features/tasks/types/sprint";
import type { Contact, Interaction } from "@/features/contacts/types/contact";
import type {
  FinanceEntry,
  PurchaseGoal,
} from "@/features/finance/types/finance";
import type { Goal, Milestone } from "@/features/goals/types/goal";
import type { Note, Snippet } from "@/features/knowledge/types/knowledge";
import type {
  Certification,
  Education,
  LearningMaterial,
  Skill,
  Study,
} from "@/features/learning/types/learning";
import type { Method } from "@/features/methods/types/method";
import type {
  ProspectLead,
  ProspectMessage,
  SendRequest,
} from "@/features/prospecting/types/prospecting";
import type { Company, Project } from "@/features/projects/types/project";
import type { Task } from "@/features/tasks/types/task";
import { sampleAppointments } from "@/lib/sample-data/agenda";
import { sampleTimeEntries } from "@/lib/sample-data/time-entries";
import {
  sampleRoutineChecks,
  sampleRoutines,
} from "@/lib/sample-data/routines";
import { sampleSprints } from "@/lib/sample-data/sprints";
import {
  sampleCertifications,
  sampleEducations,
  sampleGoals,
  sampleMaterials,
  sampleMilestones,
  sampleSkills,
  sampleStudies,
} from "@/lib/sample-data/growth";
import { sampleNotes, sampleSnippets } from "@/lib/sample-data/knowledge";
import {
  sampleContacts,
  sampleFinanceEntries,
  sampleInteractions,
  samplePurchases,
} from "@/lib/sample-data/life";
import { sampleMethods } from "@/lib/sample-data/methods";
import {
  sampleProspectLeads,
  sampleProspectMessages,
  sampleSendRequests,
} from "@/lib/sample-data/prospecting";
import {
  sampleCompanies,
  sampleProjects,
  sampleTasks,
} from "@/lib/sample-data/work";
import { currentDay } from "@/lib/today";

export type AppData = {
  companies: Company[];
  projects: Project[];
  tasks: Task[];
  sprints: Sprint[];
  notes: Note[];
  snippets: Snippet[];
  methods: Method[];
  goals: Goal[];
  milestones: Milestone[];
  studies: Study[];
  materials: LearningMaterial[];
  skills: Skill[];
  certifications: Certification[];
  educations: Education[];
  financeEntries: FinanceEntry[];
  purchases: PurchaseGoal[];
  contacts: Contact[];
  interactions: Interaction[];
  appointments: Appointment[];
  timeEntries: TimeEntry[];
  routines: Routine[];
  routineChecks: RoutineCheck[];
  /** Filled by the prospecting worker; the screen only reviews and deletes. */
  prospectLeads: ProspectLead[];
  prospectMessages: ProspectMessage[];
  /** Messages waiting for approval; the screen approves or cancels them. */
  sendRequests: SendRequest[];
};

/** Kept for the work screens written before the other modules existed. */
export type WorkData = AppData;

export type CollectionKey = keyof AppData;
type Item<K extends CollectionKey> = AppData[K][number];

/** Where the simulated data lives in this browser; also read by the import. */
export const STORAGE_KEY = "tbf-sample-data-v2";
const LEGACY_WORK_KEY = "tbf-sample-work-v1";

const initialData: AppData = {
  companies: sampleCompanies,
  projects: sampleProjects,
  tasks: sampleTasks,
  sprints: sampleSprints,
  notes: sampleNotes,
  snippets: sampleSnippets,
  methods: sampleMethods,
  goals: sampleGoals,
  milestones: sampleMilestones,
  studies: sampleStudies,
  materials: sampleMaterials,
  skills: sampleSkills,
  certifications: sampleCertifications,
  educations: sampleEducations,
  financeEntries: sampleFinanceEntries,
  purchases: samplePurchases,
  contacts: sampleContacts,
  interactions: sampleInteractions,
  appointments: sampleAppointments,
  timeEntries: sampleTimeEntries,
  routines: sampleRoutines,
  routineChecks: sampleRoutineChecks,
  prospectLeads: sampleProspectLeads,
  prospectMessages: sampleProspectMessages,
  sendRequests: sampleSendRequests,
};

const idPrefixes: Record<CollectionKey, string> = {
  companies: "c",
  projects: "p",
  tasks: "t",
  sprints: "sp",
  notes: "n",
  snippets: "s",
  methods: "mt",
  goals: "g",
  milestones: "m",
  studies: "st",
  materials: "lm",
  skills: "sk",
  certifications: "ce",
  educations: "ed",
  financeEntries: "f",
  purchases: "pu",
  contacts: "ct",
  interactions: "i",
  appointments: "ap",
  timeEntries: "te",
  routines: "rt",
  routineChecks: "rc",
  prospectLeads: "pl",
  prospectMessages: "pm",
  sendRequests: "sr",
};

const useApi = env.dataSource === "api";

const emptyData = Object.fromEntries(
  Object.keys(initialData).map((key) => [key, []]),
) as unknown as AppData;

let state: AppData | undefined;
const listeners = new Set<() => void>();

function load(): AppData {
  if (state) return state;
  if (useApi) {
    state = emptyData;
    if (typeof window !== "undefined") {
      connectRemote({
        replaceAll: (data) => commit(data),
        replaceCollections: (data) => commit({ ...load(), ...data }),
        replaceItem(key, item) {
          const data = load();
          const items = data[key] as { id: string }[];
          if (!items.some((current) => current.id === item.id)) return;
          commit({
            ...data,
            [key]: items.map((current) =>
              current.id === item.id ? item : current,
            ),
          });
        },
      });
    }
    return state;
  }
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      // Carry over work data saved before the other modules existed.
      localStorage.getItem(LEGACY_WORK_KEY);
    // Stored collections win; collections added later start from samples.
    state = raw
      ? { ...initialData, ...(JSON.parse(raw) as Partial<AppData>) }
      : initialData;
  } catch {
    state = initialData;
  }
  return state;
}

function commit(next: AppData) {
  state = next;
  if (useApi) {
    listeners.forEach((listener) => listener());
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: changes last until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppData() {
  return useSyncExternalStore(subscribe, load, () =>
    useApi ? emptyData : initialData,
  );
}

export const useWorkData = useAppData;

/** Generic create, update and delete over any collection. */
export const dataActions = {
  create<K extends CollectionKey>(key: K, item: Omit<Item<K>, "id">) {
    const created = {
      ...item,
      // With the API the browser picks a UUID the API accepts (ADR-007).
      id: useApi
        ? uuidv7()
        : `${idPrefixes[key]}-${crypto.randomUUID().slice(0, 8)}`,
    } as Item<K>;
    const data = load();
    commit({ ...data, [key]: [...data[key], created] });
    if (useApi) remote.create(key, created);
    return created;
  },
  update<K extends CollectionKey>(key: K, id: string, patch: Partial<Item<K>>) {
    const data = load();
    commit({
      ...data,
      [key]: (data[key] as Item<K>[]).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
    const updated = dataActions.get(key, id);
    if (useApi && updated) return remote.update(key, updated);
  },
  remove<K extends CollectionKey>(key: K, id: string) {
    const data = load();
    commit({
      ...data,
      [key]: (data[key] as Item<K>[]).filter((item) => item.id !== id),
    });
    if (useApi) remote.remove(key, id);
  },
  all<K extends CollectionKey>(key: K) {
    return load()[key] as Item<K>[];
  },
  get<K extends CollectionKey>(key: K, id?: string) {
    return (load()[key] as Item<K>[]).find((item) => item.id === id);
  },
  /** Local mode only: back to the sample data. */
  reset() {
    if (useApi) return;
    commit(initialData);
  },
};

export const workActions = {
  addCompany: (company: Omit<Company, "id">) =>
    dataActions.create("companies", company),
  updateCompany: (id: string, patch: Partial<Company>) =>
    dataActions.update("companies", id, patch),
  addProject: (project: Omit<Project, "id">) =>
    dataActions.create("projects", project),
  updateProject: (id: string, patch: Partial<Project>) =>
    dataActions.update("projects", id, patch),
  addTask: (task: Omit<Task, "id">) =>
    dataActions.create("tasks", {
      ...task,
      completedAt: task.status === "done" ? currentDay() : undefined,
    }),
  updateTask(id: string, patch: Partial<Task>) {
    const task = dataActions.get("tasks", id);
    if (!task) return;
    const next = { ...task, ...patch };
    if (
      "projectId" in patch &&
      patch.projectId !== task.projectId &&
      !("sprintId" in patch)
    )
      next.sprintId = undefined;
    // Completing a task records when; reopening it clears that.
    if (next.status === "done" && task.status !== "done")
      next.completedAt = currentDay();
    if (next.status !== "done") next.completedAt = undefined;
    dataActions.update("tasks", id, next);
  },
  addSprint: (sprint: Omit<Sprint, "id">) =>
    dataActions.create("sprints", sprint),
  updateSprint: (id: string, patch: Partial<Sprint>) =>
    dataActions.update("sprints", id, patch),
  deleteSprint(id: string) {
    const data = load();
    commit({
      ...data,
      sprints: data.sprints.filter((sprint) => sprint.id !== id),
      tasks: data.tasks.map((task) =>
        task.sprintId === id ? { ...task, sprintId: undefined } : task,
      ),
    });
    if (useApi) remote.remove("sprints", id);
  },
  /** Removes the task; routines and time entries stay, unlinked. */
  deleteTask(id: string) {
    const data = load();
    commit({
      ...data,
      tasks: data.tasks.filter((task) => task.id !== id),
      routines: data.routines.map((routine) =>
        routine.taskId === id ? { ...routine, taskId: undefined } : routine,
      ),
      timeEntries: data.timeEntries.map((entry) =>
        entry.taskId === id ? { ...entry, taskId: undefined } : entry,
      ),
    });
    if (useApi) remote.remove("tasks", id);
  },
  /** RN-34: removes the routine and its checks; time entries stay, unlinked. */
  deleteRoutine(id: string) {
    const data = load();
    commit({
      ...data,
      routines: data.routines.filter((routine) => routine.id !== id),
      routineChecks: data.routineChecks.filter(
        (check) => check.routineId !== id,
      ),
      timeEntries: data.timeEntries.map((entry) =>
        entry.routineId === id ? { ...entry, routineId: undefined } : entry,
      ),
    });
    if (useApi) remote.remove("routines", id);
  },
  /** Removes the project; its tasks and knowledge stay, unlinked. */
  deleteProject(id: string) {
    const data = load();
    const unlink = <T extends { projectIds: string[] }>(item: T) =>
      item.projectIds.includes(id)
        ? { ...item, projectIds: item.projectIds.filter((p) => p !== id) }
        : item;
    commit({
      ...data,
      projects: data.projects.filter((project) => project.id !== id),
      sprints: data.sprints.filter((sprint) => sprint.projectId !== id),
      tasks: data.tasks.map((task) =>
        task.projectId === id
          ? { ...task, projectId: undefined, sprintId: undefined }
          : task,
      ),
      routines: data.routines.map((routine) =>
        routine.projectId === id
          ? { ...routine, projectId: undefined }
          : routine,
      ),
      notes: data.notes.map(unlink),
      snippets: data.snippets.map(unlink),
    });
    if (useApi) remote.remove("projects", id);
  },
  /** Only companies without projects can be deleted; contacts are unlinked. */
  deleteCompany(id: string) {
    const data = load();
    if (data.projects.some((project) => project.companyId === id)) return;
    commit({
      ...data,
      companies: data.companies.filter((company) => company.id !== id),
      contacts: data.contacts.map((contact) =>
        contact.companyId === id
          ? { ...contact, companyId: undefined }
          : contact,
      ),
    });
    if (useApi) remote.remove("companies", id);
  },
  reset: () => dataActions.reset(),
};

/** Lookup helpers over a snapshot from useAppData(). */
export function selectors(data: AppData) {
  return {
    findCompany: (id?: string) =>
      data.companies.find((company) => company.id === id),
    findProject: (id?: string) =>
      data.projects.find((project) => project.id === id),
    findTask: (id?: string) => data.tasks.find((task) => task.id === id),
    findGoal: (id?: string) => data.goals.find((goal) => goal.id === id),
    projectsOfCompany: (companyId: string) =>
      data.projects.filter((project) => project.companyId === companyId),
    tasksOfProject: (projectId: string) =>
      data.tasks.filter((task) => task.projectId === projectId),
    projectsById: new Map(
      data.projects.map((project) => [project.id, project]),
    ),
  };
}
