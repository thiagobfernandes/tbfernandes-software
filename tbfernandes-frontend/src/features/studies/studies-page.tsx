"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeading } from "@/components/shared/page-heading";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { MetricCard } from "@/components/shared/metric-card";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { errorMessage } from "@/lib/errors";
import { CourseList, CourseEditor } from "./course-editor";
import { CourseOutline } from "./course-outline";
import { LessonView } from "./lesson-view";
import {
  href,
  lessons,
  libraryApi,
  type Content,
  type Library,
} from "./library";

import { MaterialLibrary } from "./material-library";

function CourseCard({ course, items }: { course: Content; items: Content[] }) {
  const all = lessons(items, course.id);
  const done = all.filter((item) => item.completed).length;
  const last = recent(all)[0];
  const next =
    last && !last.completed ? last : all.find((item) => !item.completed);
  return (
    <article className="space-y-2 border-b py-3">
      <div className="flex justify-between gap-3">
        <Link href={href(course.id)} className="font-semibold hover:underline">
          {course.title}
        </Link>
        <span className="text-sm text-muted-foreground">
          {done}/{all.length} aulas
        </span>
      </div>
      <p className="text-sm text-muted-foreground">
        {course.metadata.description}
      </p>
      <ProgressBar
        value={all.length ? (100 * done) / all.length : 0}
        label={"Progresso em " + course.title}
      />
      {last && <p className="text-sm">Última aula · {last.title}</p>}
      <div className="flex flex-wrap gap-2">
        {next && (
          <Button asChild>
            <Link href={href(course.id, next.id)}>
              {last ? "Continuar estudando" : "Iniciar curso"}
            </Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href={href(course.id)}>Ver unidades</Link>
        </Button>
      </div>
    </article>
  );
}
function recent(items: Content[]) {
  return items
    .filter((item) => item.lastAccess)
    .sort((left, right) => right.lastAccess!.localeCompare(left.lastAccess!));
}
function Dashboard({
  data,
  update,
  busy,
}: {
  data: Library;
  update: () => void;
  busy: boolean;
}) {
  const courses = data.items.filter(
    (item) => item.kind === "course" && !item.archived,
  );
  const history = recent(data.items);
  const inProgress = courses.filter((course) => {
    const sequence = lessons(data.items, course.id);
    return (
      sequence.some((lesson) => lesson.lastAccess) &&
      sequence.some((lesson) => !lesson.completed)
    );
  });
  return (
    <>
      <PageHeading
        title="Estudos"
        description="Seus cursos, práticas e revisões."
        actions={
          <Button variant="outline" disabled={busy} onClick={update}>
            {busy ? "Atualizando…" : "Atualizar catálogo"}
          </Button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="Tempo de estudo"
          value={Math.floor(data.stats.seconds / 60)}
          unit="min"
        />
        <MetricCard
          label="Aulas concluídas"
          value={data.items.filter((item) => item.completed).length}
        />
        <MetricCard
          label="Taxa de acertos"
          value={
            data.stats.attempts
              ? Math.round((data.stats.correct * 100) / data.stats.attempts) +
                "%"
              : "—"
          }
        />
      </div>
      {inProgress.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Em andamento</h2>
          {inProgress.map((course) => (
            <CourseCard key={course.id} course={course} items={data.items} />
          ))}
        </section>
      )}
      {courses.length > inProgress.length && (
        <h2 className="text-lg font-semibold">Cursos disponíveis</h2>
      )}
      {courses
        .filter((course) => !inProgress.includes(course))
        .map((course) => (
          <CourseCard key={course.id} course={course} items={data.items} />
        ))}
      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">Atividade recente</h2>
          {history.length ? (
            history.slice(0, 8).map((item) => (
              <p key={item.id} className="border-t py-2">
                {item.title} ·{" "}
                {new Date(item.lastAccess!).toLocaleDateString("pt-BR")}
              </p>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Suas aulas acessadas aparecerão aqui.
            </p>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Revisões pendentes</h2>
          {data.reviews.length ? (
            data.reviews.map((review) => {
              const course = courses.find((entry) =>
                lessons(data.items, entry.id).some(
                  (item) => item.id === review.lesson,
                ),
              );
              return (
                <Link
                  key={review.lesson + review.title}
                  className="block py-2 underline"
                  href={href(course?.id, review.lesson)}
                >
                  {review.title}
                </Link>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum exercício para retomar.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
export function StudiesPage() {
  if (env.dataSource !== "api")
    return (
      <PageContainer>
        <PageHeading
          title="Estudos"
          description="Os cursos usam o banco de dados do software. Abra a versão conectada à API para estudar e salvar seu progresso."
        />
      </PageContainer>
    );
  return <StudiesNavigation />;
}
function StudiesNavigation() {
  const params = useSearchParams();
  const tab = params.get("course")
    ? "courses"
    : params.get("tab") || "overview";
  const reader =
    ["materials", "presentations"].includes(tab) && params.has("material");
  return (
    <>
      {!reader && !params.has("lesson") && (
        <nav
          aria-label="Navegação de estudos"
          className="flex flex-wrap gap-1 border-b px-4 py-2"
        >
          {Object.entries({
            overview: "Visão geral",
            courses: "Cursos",
            presentations: "Apresentações",
            materials: "Materiais",
            history: "Histórico e progresso",
            reviews: "Revisões",
          }).map(([key, label]) => (
            <Button
              key={key}
              asChild
              size="sm"
              variant={key === tab ? "secondary" : "ghost"}
            >
              <Link
                aria-current={key === tab ? "page" : undefined}
                href={key === "overview" ? "/studies" : "/studies?tab=" + key}
              >
                {label}
              </Link>
            </Button>
          ))}
        </nav>
      )}
      {["materials", "presentations"].includes(tab) ? (
        <MaterialLibrary
          key={params.get("material") || tab}
          presentations={tab === "presentations"}
          id={params.get("material")}
          initialPage={Number(params.get("page"))}
        />
      ) : (
        <ConnectedStudies />
      )}
    </>
  );
}
function ConnectedStudies() {
  const params = useSearchParams();
  const courseId = params.get("course");
  const lessonId = params.get("lesson");
  const [data, setData] = useState<Library>();
  const [failure, setFailure] = useState("");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    libraryApi
      .load()
      .then((value) => {
        if (active) {
          setData(value);
          setFailure("");
        }
      })
      .catch((error) => {
        if (active) setFailure(errorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [courseId, lessonId, revision]);
  async function start() {
    setBusy(true);
    try {
      const result = await libraryApi.import();
      if (result.failed) setFailure("Falha na importação do catálogo.");
      else refresh((value) => value + 1);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  if (failure)
    return (
      <PageContainer>
        <PageHeading title="Estudos" />
        <p role="alert">{failure}</p>
        <Button
          onClick={() => {
            setFailure("");
            refresh((value) => value + 1);
          }}
        >
          Tentar novamente
        </Button>
      </PageContainer>
    );
  if (!data) return <PageSkeleton variant="metrics-list" />;
  const course = data.items.find(
    (item) => item.kind === "course" && item.id === courseId,
  );
  const lesson =
    course &&
    lessons(data.items, course.id).find((item) => item.id === lessonId);
  if ((courseId && !course) || (lessonId && !lesson))
    return (
      <PageContainer>
        <PageHeading title="Conteúdo indisponível" />
        <Link className="underline" href="/studies">
          Voltar aos estudos
        </Link>
      </PageContainer>
    );
  if (params.get("tab") === "reviews" && !course)
    return (
      <PageContainer>
        <PageHeading title="Revisões" />
        {data.reviews.length ? (
          data.reviews.map((r) => (
            <Link
              key={r.lesson + r.title}
              className="block underline"
              href={href(
                data.items.find(
                  (c) =>
                    c.kind === "course" &&
                    lessons(data.items, c.id).some((l) => l.id === r.lesson),
                )?.id,
                r.lesson,
              )}
            >
              {r.title}
            </Link>
          ))
        ) : (
          <p>Nenhum exercício para retomar.</p>
        )}
      </PageContainer>
    );
  if (params.get("tab") === "courses" && !course)
    return (
      <PageContainer>
        <PageHeading
          title="Cursos"
          actions={
            <Button disabled={busy} onClick={start}>
              {busy
                ? "Atualizando…"
                : data.items.length
                  ? "Atualizar catálogo"
                  : "Importar curso de Matemática"}
            </Button>
          }
        />
        <CourseList items={data.items} refresh={() => refresh((n) => n + 1)} />
      </PageContainer>
    );
  if (params.get("tab") === "history" && !course) {
    const history = recent(data.items);
    const owners = new Map(
      data.items
        .filter((c) => c.kind === "course")
        .flatMap((course) =>
          lessons(data.items, course.id).map((l) => [l.id, course.id] as const),
        ),
    );
    return (
      <PageContainer>
        <PageHeading title="Histórico e progresso" />
        <p>
          {Math.floor(data.stats.seconds / 60)} min de estudo ·{" "}
          {history.filter((l) => l.completed).length} aulas concluídas
        </p>
        {history.length ? (
          <ul className="divide-y">
            {history.map((l) => {
              return (
                <li
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <Link href={href(owners.get(l.id), l.id)}>{l.title}</Link>
                  <span className="text-xs text-muted-foreground">
                    {l.completed ? "Concluída" : "Em andamento"} ·{" "}
                    {new Date(l.lastAccess!).toLocaleString("pt-BR")}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>Seu histórico começa ao abrir uma aula.</p>
        )}
      </PageContainer>
    );
  }
  if (course && lesson)
    return <LessonView course={course} lesson={lesson} items={data.items} />;
  return (
    <PageContainer>
      {course ? (
        <>
          <Link href="/studies" className="text-sm text-muted-foreground">
            ← Estudos
          </Link>
          <PageHeading
            title={course.title}
            description={course.metadata.description}
          />
          {course.personal && (
            <CourseEditor
              course={course}
              items={data.items}
              saved={() => refresh((n) => n + 1)}
            />
          )}
          <CourseOutline course={course} items={data.items} />
        </>
      ) : data.items.length ? (
        <Dashboard data={data} update={start} busy={busy} />
      ) : (
        <>
          <PageHeading
            title="Estudos"
            description="Crie um curso pessoal ou importe o catálogo de Matemática."
          />
          <div>
            <Button asChild>
              <Link href="/studies?tab=courses">Meus cursos</Link>
            </Button>{" "}
            <Button variant="outline" onClick={start} disabled={busy}>
              {busy ? "Importando…" : "Importar curso de Matemática"}
            </Button>
          </div>
        </>
      )}
    </PageContainer>
  );
}
