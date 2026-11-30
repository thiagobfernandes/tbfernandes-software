import Link from "next/link";
import { useState } from "react";
import {
  Check,
  ChevronRight,
  Circle,
  CirclePlay,
  FileText,
  Link2,
  ListChecks,
  Search,
} from "lucide-react";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Input } from "@/components/ui/input";
import { children, href, kindLabels, type Content } from "./library";

const icons = {
  video: CirclePlay,
  article: FileText,
  exercise: ListChecks,
  quiz: ListChecks,
  external_resource: Link2,
};
const searchable = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

export function LessonTree({
  items,
  course,
  lesson,
  completed,
  onChoose,
}: {
  items: Content[];
  course: Content;
  lesson: Content;
  completed: ReadonlySet<string>;
  onChoose: () => void;
}) {
  const [query, setQuery] = useState("");
  const term = searchable(query.trim());
  const isDone = (item: Content) => item.completed || completed.has(item.id);
  const units = children(items, course.id).map((unit) => ({
    unit,
    topics: children(items, unit.id).map((topic) => {
      const all = children(items, topic.id);
      return {
        topic,
        all,
        matching: all.filter((entry) =>
          searchable([unit.title, topic.title, entry.title].join(" ")).includes(
            term,
          ),
        ),
      };
    }),
  }));
  const entries = units.flatMap((unit) =>
    unit.topics.flatMap((topic) => topic.all),
  );
  const count = entries.filter(isDone).length;
  const summary =
    "flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded px-2 py-1.5 hover:bg-muted [&::-webkit-details-marker]:hidden [&>svg]:shrink-0";
  return (
    <nav
      aria-label="Aulas do curso"
      className="flex h-full min-h-0 flex-col bg-sidebar"
    >
      <div className="space-y-3 border-b px-3 py-3">
        <h2 className="font-semibold">{course.title}</h2>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            {count} de {entries.length} aulas concluídas
          </p>
          <ProgressBar
            value={entries.length ? (100 * count) / entries.length : 0}
            label="Progresso do curso"
          />
        </div>
        <label className="relative block">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Buscar aulas"
            placeholder="Buscar aulas"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 pl-8"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-1.5 py-2 text-sm">
        {units.map(({ unit, topics }) => {
          const all = topics.flatMap((group) => group.all);
          if (!topics.some((group) => group.matching.length)) return null;
          return (
            <details
              key={unit.id + Boolean(term)}
              open={
                !!term ||
                topics.some((group) => group.topic.id === lesson.parent)
              }
              className="group/unit"
            >
              <summary className={summary}>
                <ChevronRight className="size-3.5 group-open/unit:rotate-90" />
                <span className="min-w-0 flex-1 font-medium">{unit.title}</span>
                <small
                  className="text-muted-foreground tabular-nums"
                  aria-label="Aulas concluídas"
                >
                  {all.filter(isDone).length}/{all.length}
                </small>
              </summary>
              {topics
                .filter((group) => group.matching.length)
                .map(({ topic, matching }) => (
                  <details
                    key={topic.id}
                    open={!!term || topic.id === lesson.parent}
                    className="group/topic ml-3 border-l pl-1"
                  >
                    <summary className={summary}>
                      <ChevronRight className="size-3 group-open/topic:rotate-90" />
                      {topic.title}
                    </summary>
                    {matching.map((entry) => {
                      const kinds = [
                        ...new Set(
                          children(items, entry.id).map(
                            (resource) => resource.kind,
                          ),
                        ),
                      ];
                      const Status = isDone(entry) ? Check : Circle;
                      return (
                        <Link
                          key={entry.id}
                          onClick={onChoose}
                          href={href(course.id, entry.id)}
                          aria-current={
                            entry.id === lesson.id ? "page" : undefined
                          }
                          className="ml-2 flex min-h-8 items-center gap-1.5 rounded px-2 py-1.5 hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-primary"
                        >
                          <Status
                            className="size-3 shrink-0"
                            aria-label={
                              isDone(entry) ? "Concluída" : "Em aberto"
                            }
                          />
                          <span className="min-w-0 flex-1">{entry.title}</span>
                          {kinds.map((kind) => {
                            if (!(kind in icons)) return null;
                            const Icon = icons[kind as keyof typeof icons];
                            return (
                              <span key={kind} title={kindLabels[kind]}>
                                <Icon
                                  className="size-3 text-muted-foreground"
                                  aria-label={kindLabels[kind]}
                                />
                              </span>
                            );
                          })}
                        </Link>
                      );
                    })}
                  </details>
                ))}
            </details>
          );
        })}
        {!units.some((unit) =>
          unit.topics.some((group) => group.matching.length),
        ) && (
          <p role="status" className="p-2 text-muted-foreground">
            Nenhuma aula encontrada.
          </p>
        )}
      </div>
    </nav>
  );
}
