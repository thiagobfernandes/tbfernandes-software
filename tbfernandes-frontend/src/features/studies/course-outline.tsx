import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { children, href, kindLabels, type Content } from "./library";

export function CourseOutline({
  course,
  items,
  active,
  completed = false,
}: {
  course: Content;
  items: Content[];
  active?: Content;
  completed?: boolean;
}) {
  return (
    <nav aria-label="Conteúdo do curso" className="divide-y border-y">
      {children(items, course.id).map((unit, index) => {
        const topics = children(items, unit.id);
        return (
          <details
            key={unit.id}
            open={
              active
                ? topics.some((topic) => topic.id === active.parent)
                : index === 0
            }
            className="py-2"
          >
            <summary className="cursor-pointer font-medium">
              {unit.title}
            </summary>
            {topics.map((topic) => (
              <div className="mt-3 space-y-2" key={topic.id}>
                <p className="text-sm text-muted-foreground">{topic.title}</p>
                {children(items, topic.id).map((lesson) => {
                  const resources = children(items, lesson.id);
                  const done =
                    lesson.completed || (lesson.id === active?.id && completed);
                  const Icon = done ? CheckCircle2 : Circle;
                  return (
                    <Link
                      key={lesson.id}
                      href={href(course.id, lesson.id)}
                      aria-current={
                        active?.id === lesson.id ? "page" : undefined
                      }
                      className="flex gap-2 rounded-md p-2 hover:bg-muted aria-[current=page]:bg-muted"
                    >
                      <Icon
                        aria-label={done ? "Concluída" : "Em aberto"}
                        className="mt-1 size-4 shrink-0 text-primary"
                      />
                      <span>
                        {lesson.title}
                        <small className="block text-muted-foreground">
                          {[
                            ...new Set(
                              resources.map(
                                (resource) => kindLabels[resource.kind],
                              ),
                            ),
                          ].join(" · ")}
                          {lesson.metadata.duration &&
                            " · " +
                              Math.ceil(lesson.metadata.duration / 60) +
                              " min"}
                        </small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </details>
        );
      })}
    </nav>
  );
}
