import { apiFetch } from "@/lib/api/client";

export interface Content {
  id: string;
  parent: string | null;
  key: string;
  kind:
    | "course"
    | "unit"
    | "topic"
    | "lesson"
    | "article"
    | "video"
    | "exercise"
    | "quiz"
    | "external_resource";
  title: string;
  personal: boolean;
  archived: boolean;
  order: number;
  completed: boolean;
  position: number;
  lastAccess: string | null;
  metadata: {
    description: string;
    source: string;
    language: string;
    material?: string;
    url?: string;
    externalId?: string;
    embedProvider?: "youtube";
    duration?: number;
    choices?: string[];
    hint?: string;
    formula?: string;
    transcript?: string;
    prerequisite?: string;
  };
}
export interface Library {
  items: Content[];
  stats: { seconds: number; correct: number; attempts: number };
  reviews: { lesson: string; title: string }[];
}
const root = "/api/v1/course-library";
export const libraryApi = {
  saveContent: (
    id: string,
    body: {
      kind: Content["kind"];
      parent: string | null;
      title: string;
      description: string;
      order: number;
      url?: string;
      answer?: string;
      material?: string;
    },
  ) => apiFetch<void>(root + "/content/" + id, { method: "PUT", body }),
  archive: (id: string, archived: boolean) =>
    apiFetch<void>(root + "/courses/" + id + "/archive", {
      method: "PUT",
      body: { archived },
    }),
  load: () => apiFetch<Library>(root),
  import: () =>
    apiFetch<{ failed: number }>(root + "/imports", { method: "POST" }),
  visit: (lesson: string, id: string, seconds: number, completed = false) =>
    apiFetch<void>(root + "/lessons/" + lesson, {
      method: "PUT",
      body: { id, seconds, completed },
      keepalive: true,
    }),
  position: (
    video: string,
    seconds: number,
    id: string,
    sequence: number,
    watched: number,
  ) =>
    apiFetch<void>(root + "/videos/" + video, {
      method: "PUT",
      body: { seconds, id, sequence, watched },
      keepalive: true,
    }),
  attempt: (resource: string, id: string, answer: string, seconds: number) =>
    apiFetch<{ correct: boolean; explanation: string }>(
      root + "/exercises/" + resource + "/attempts",
      { method: "POST", body: { id, answer, seconds } },
    ),
};
// The API returns immutable snapshots in course order. Index each snapshot once.
const childIndexes = new WeakMap<Content[], Map<string, Content[]>>();
export function children(items: Content[], id: string) {
  let index = childIndexes.get(items);
  if (!index) {
    index = new Map();
    for (const item of items) {
      if (!item.parent) continue;
      const siblings = index.get(item.parent);
      if (siblings) siblings.push(item);
      else index.set(item.parent, [item]);
    }
    childIndexes.set(items, index);
  }
  return index.get(id) ?? [];
}
export function lessons(items: Content[], course: string) {
  return children(items, course).flatMap((unit) =>
    children(items, unit.id).flatMap((topic) => children(items, topic.id)),
  );
}
export const href = (course?: string, lesson?: string) =>
  "/studies" +
  (course ? "?course=" + encodeURIComponent(course) : "") +
  (lesson ? "&lesson=" + encodeURIComponent(lesson) : "");
export const kindLabels: Record<Content["kind"], string> = {
  course: "Curso",
  unit: "Unidade",
  topic: "Tópico",
  lesson: "Aula",
  article: "Leitura",
  video: "Vídeo",
  exercise: "Exercício",
  quiz: "Avaliação",
  external_resource: "Material complementar",
};
