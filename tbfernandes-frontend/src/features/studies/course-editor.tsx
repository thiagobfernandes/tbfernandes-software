"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uuidv7 } from "@/lib/api/uuid";
import { errorMessage } from "@/lib/errors";
import {
  children,
  href,
  kindLabels,
  libraryApi,
  lessons,
  type Content,
} from "./library";
import { materialList, type Material } from "./materials";

const fields = "h-9 rounded-md border bg-background px-2 text-sm";
const childKinds: Partial<Record<Content["kind"], Content["kind"][]>> = {
  course: ["unit"],
  unit: ["topic"],
  topic: ["lesson"],
  lesson: ["article", "external_resource", "video", "exercise"],
};
function ContentForm({
  item,
  parent,
  items,
  saved,
  cancel,
}: {
  item?: Content;
  parent?: Content;
  items: Content[];
  saved: () => void;
  cancel: () => void;
}) {
  const [id] = useState(() => item?.id ?? uuidv7());
  const kinds = parent ? (childKinds[parent.kind] ?? []) : ["course" as const];
  const [kind, setKind] = useState<Content["kind"]>(item?.kind ?? kinds[0]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (kind !== "external_resource") return;
    let live = true;
    materialList()
      .then((list) => live && setMaterials(list))
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [kind]);
  return (
    <form
      className="grid gap-2 border-y bg-muted/30 p-3 text-sm sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const value = (key: string) => String(form.get(key) ?? "").trim();
        setBusy(true);
        setError("");
        try {
          await libraryApi.saveContent(id, {
            kind,
            parent: item?.parent ?? parent?.id ?? null,
            title: value("title"),
            description: value("description"),
            order: Number(value("order")),
            url: value("url") || undefined,
            material: value("material") || undefined,
            answer: value("answer") || undefined,
          });
          saved();
        } catch (e) {
          setError(errorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Título
        <Input
          autoFocus
          required
          maxLength={200}
          name="title"
          defaultValue={item?.title}
        />
      </label>
      <label>
        Ordem
        <Input
          required
          name="order"
          type="number"
          min={0}
          max={100000}
          defaultValue={
            item?.order ??
            (parent
              ? Math.max(0, ...children(items, parent.id).map((c) => c.order)) +
                1
              : 0)
          }
        />
      </label>
      {!item && kinds.length > 1 && (
        <label>
          Tipo de conteúdo
          <select
            className={fields + " block w-full"}
            value={kind}
            onChange={(e) => setKind(e.target.value as Content["kind"])}
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {kindLabels[k]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="sm:col-span-2">
        {kind === "article" ? "Conteúdo em Markdown" : "Descrição"}
        <Textarea
          maxLength={20000}
          name="description"
          defaultValue={item?.metadata.description}
        />
      </label>
      {(kind === "video" || kind === "external_resource") && (
        <label>
          Endereço {kind === "video" ? "do vídeo" : "externo"}
          <Input
            type="url"
            name="url"
            required={kind === "video"}
            defaultValue={item?.metadata.url}
          />
        </label>
      )}
      {kind === "external_resource" && (
        <label>
          Material da biblioteca
          <select
            className={fields + " block w-full"}
            name="material"
            defaultValue={item?.metadata.material}
          >
            <option value="">Selecionar material</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === "exercise" && (
        <label>
          Resposta numérica
          <Input
            name="answer"
            inputMode="decimal"
            required
            pattern={String.raw`[+\-]?[0-9]+([.,][0-9]+)?`}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-1 sm:col-span-2">
        <Button size="sm" disabled={busy}>
          {busy ? "Salvando…" : "Salvar"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={cancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function CourseEditor({
  course,
  items,
  saved,
}: {
  course: Content;
  items: Content[];
  saved: () => void;
}) {
  const [editing, setEditing] = useState<{ node: Content; add: boolean }>();
  function branch(node: Content): React.ReactNode {
    const kinds = childKinds[node.kind];
    return (
      <li key={node.id}>
        <div className="flex flex-wrap items-center gap-2 border-b py-1">
          <span className="text-xs text-muted-foreground">
            {kindLabels[node.kind]}
          </span>
          <span className="mr-auto text-sm">{node.title}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEditing({ node, add: false })}
          >
            Editar
          </Button>
          {kinds && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditing({ node, add: true })}
            >
              Adicionar{" "}
              {kinds.length === 1
                ? kindLabels[kinds[0]].toLocaleLowerCase()
                : "conteúdo"}
            </Button>
          )}
        </div>
        {editing?.node.id === node.id && (
          <ContentForm
            key={node.id + editing.add}
            item={editing.add ? undefined : node}
            parent={editing.add ? node : undefined}
            items={items}
            cancel={() => setEditing(undefined)}
            saved={() => {
              setEditing(undefined);
              saved();
            }}
          />
        )}
        {kinds && (
          <ul className="ml-3 border-l pl-2">
            {children(items, node.id).map(branch)}
          </ul>
        )}
      </li>
    );
  }
  return (
    <details className="border-y py-2">
      <summary className="cursor-pointer text-sm font-medium">
        Organizar conteúdo do curso
      </summary>
      <ul>{branch(course)}</ul>
    </details>
  );
}

export function CourseList({
  items,
  refresh,
}: {
  items: Content[];
  refresh: () => void;
}) {
  const [query, setQuery] = useState(""),
    [archived, setArchived] = useState(false),
    [adding, setAdding] = useState(false),
    [error, setError] = useState("");
  const courses = items.filter(
    (c) =>
      c.kind === "course" &&
      !!c.archived === archived &&
      c.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input
          type="search"
          className="max-w-sm"
          placeholder="Buscar curso"
          aria-label="Buscar curso"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className={fields}
          aria-label="Situação dos cursos"
          value={archived ? "archived" : "active"}
          onChange={(e) => setArchived(e.target.value === "archived")}
        >
          <option value="active">Ativos</option>
          <option value="archived">Arquivados</option>
        </select>
        <Button onClick={() => setAdding(true)}>Criar curso</Button>
      </div>
      {adding && (
        <ContentForm
          items={items}
          cancel={() => setAdding(false)}
          saved={() => {
            setAdding(false);
            setArchived(false);
            setQuery("");
            refresh();
          }}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <ul className="divide-y border-y">
        {courses.map((course) => {
          const all = lessons(items, course.id);
          const recent = all
            .filter((l) => l.lastAccess)
            .sort((a, b) => b.lastAccess!.localeCompare(a.lastAccess!))[0];
          const next =
            recent && !recent.completed
              ? recent
              : (all.find((l) => !l.completed) ?? recent);
          return (
            <li
              key={course.id}
              className="flex flex-wrap items-center gap-3 py-2"
            >
              <div className="min-w-36 flex-1">
                <Link
                  className="font-medium hover:underline"
                  href={href(course.id)}
                >
                  {course.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {all.filter((l) => l.completed).length}/{all.length} aulas
                  concluídas
                  {recent &&
                    " · Último acesso em " +
                      new Date(recent.lastAccess!).toLocaleDateString("pt-BR")}
                </p>
              </div>
              {next && (
                <Button size="sm" asChild variant="secondary">
                  <Link href={href(course.id, next.id)}>
                    {recent ? "Continuar" : "Estudar"}
                  </Link>
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  try {
                    await libraryApi.archive(course.id, !archived);
                    refresh();
                  } catch (e) {
                    setError(errorMessage(e));
                  }
                }}
              >
                {archived ? "Restaurar" : "Arquivar"}
              </Button>
            </li>
          );
        })}
      </ul>
      {!courses.length && (
        <p className="text-sm text-muted-foreground">
          Nenhum curso nesta seleção.
        </p>
      )}
    </section>
  );
}
