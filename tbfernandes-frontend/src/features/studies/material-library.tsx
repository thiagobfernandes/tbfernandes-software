"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/shared/page-heading";
import { PageContainer } from "@/components/layout/page-container";
import { apiFetch } from "@/lib/api/client";
import { uuidv7 } from "@/lib/api/uuid";
import { errorMessage } from "@/lib/errors";
import { useAppData } from "@/lib/sample-data/store";
import { libraryApi, type Content } from "./library";
import {
  formats,
  materialRoot,
  materialList,
  materialHref,
  type Material,
  type MaterialKind,
} from "./materials";
import { MaterialReader } from "./material-reader";
export const fieldClass =
  "h-9 w-full rounded-md border bg-background px-2 text-sm";
export function MaterialLibrary({
  id,
  initialPage,
  presentations = false,
}: {
  id: string | null;
  presentations?: boolean;
  initialPage: number;
}) {
  const [items, setItems] = useState<Material[]>(),
    [error, setError] = useState(""),
    [revision, reload] = useState(0);
  const [editing, setEditing] = useState<string>();
  const [adding, setAdding] = useState(false),
    [query, setQuery] = useState("");
  useEffect(() => {
    let live = true;
    materialList()
      .then((v) => {
        if (live) {
          setItems(v);
          setError("");
        }
      })
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [revision, id]);
  if (error)
    return (
      <PageContainer>
        <p role="alert">{error}</p>
        <Button onClick={() => reload((n) => n + 1)}>Tentar novamente</Button>
      </PageContainer>
    );
  if (!items)
    return (
      <p className="p-5" role="status">
        Carregando materiais…
      </p>
    );
  const selected = items.find((m) => m.id === id);
  if (id)
    return selected ? (
      <MaterialReader
        key={id}
        presentations={presentations}
        material={selected}
        initialPage={initialPage}
      />
    ) : (
      <PageContainer>
        Material indisponível.{" "}
        <Link href="/studies?tab=materials">Voltar à biblioteca</Link>
      </PageContainer>
    );
  const visible = items
    .filter((m) => !presentations || ["pptx", "slides", "pdf"].includes(m.kind))
    .filter((m) =>
      [m.title, m.discipline, m.subject, ...m.tags]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
    );
  return (
    <PageContainer>
      <PageHeading
        title={presentations ? "Apresentações" : "Materiais de estudo"}
        actions={
          <Button onClick={() => setAdding((v) => !v)}>
            {adding
              ? "Cancelar"
              : presentations
                ? "Importar apresentação"
                : "Adicionar material"}
          </Button>
        }
      />
      {adding && <MaterialForm presentations={presentations} />}
      <Input
        type="search"
        aria-label="Buscar materiais"
        placeholder="Buscar por título, disciplina, assunto ou tag…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="divide-y">
        {visible.map((m) => (
          <li key={m.id}>
            <div className="flex items-center justify-between gap-2">
              <Link
                href={materialHref(m.id, null, presentations)}
                className="block py-3 hover:text-primary"
              >
                <strong>{m.title}</strong>
                <div className="text-sm text-muted-foreground">
                  {[formats[m.kind], m.discipline, m.subject, ...m.tags]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </Link>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditing(editing === m.id ? undefined : m.id)}
              >
                Organizar
              </Button>
            </div>
            {editing === m.id && (
              <Organization
                material={m}
                saved={() => {
                  setEditing(undefined);
                  reload((n) => n + 1);
                }}
              />
            )}
          </li>
        ))}
      </ul>
      {!visible.length && (
        <p className="text-muted-foreground">
          {query
            ? "Nenhum material encontrado."
            : "Sua biblioteca ainda está vazia."}
        </p>
      )}
    </PageContainer>
  );
}
function MaterialForm({ presentations }: { presentations: boolean }) {
  const [clientId] = useState(uuidv7);
  const { notes } = useAppData();
  const router = useRouter();
  const [kind, setKind] = useState<MaterialKind>(
      presentations ? "slides" : "pdf",
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [courses, setCourses] = useState<Content[]>([]);
  useEffect(() => {
    let live = true;
    libraryApi
      .load()
      .then(
        (data) =>
          live && setCourses(data.items.filter((c) => c.kind === "course")),
      )
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return (
    <form
      className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        if (!body.get("course")) body.delete("course");
        setBusy(true);
        setError("");
        try {
          const { id } = await apiFetch<{ id: string }>(materialRoot, {
            method: "POST",
            clientId,
            body,
          });
          router.push(materialHref(id, null, presentations));
        } catch (e) {
          setError(errorMessage(e));
          setBusy(false);
        }
      }}
    >
      <label>
        Título
        <Input name="title" maxLength={200} required />
      </label>
      <label>
        Tipo
        <select
          className={fieldClass}
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as MaterialKind)}
        >
          {Object.entries(formats)
            .filter(
              ([key]) => !presentations || ["slides", "pptx"].includes(key),
            )
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
      </label>
      <div className="sm:col-span-2">
        {kind === "note" ? (
          <label>
            Nota existente
            <select name="note" required className={fieldClass} defaultValue="">
              <option value="">Selecionar nota</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </label>
        ) : kind === "link" ? (
          <label>
            Endereço do material
            <Input name="url" type="url" required />
          </label>
        ) : (
          <label>
            Arquivo (até 9 MB)
            <Input
              key={kind}
              name="file"
              type="file"
              accept={
                kind === "pptx"
                  ? ".pptx"
                  : kind === "image"
                    ? "image/png,image/jpeg,image/webp"
                    : ".pdf"
              }
              required
            />
          </label>
        )}
      </div>
      <label>
        Disciplina
        <Input name="discipline" maxLength={160} />
      </label>
      <label>
        Assunto
        <Input name="subject" maxLength={160} />
      </label>
      <label>
        Tags separadas por vírgula
        <Input name="tags" maxLength={1000} />
      </label>
      <label>
        Curso
        <select className={fieldClass} name="course">
          <option value="">Sem curso</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        Descrição
        <Textarea name="description" maxLength={4000} />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy} className="w-fit">
        {busy ? "Preparando material…" : "Salvar material"}
      </Button>
    </form>
  );
}

function Organization({
  material: m,
  saved,
}: {
  material: Material;
  saved: () => void;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="mb-3 flex flex-wrap items-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        try {
          await apiFetch(materialRoot + "/" + m.id + "/organization", {
            method: "PUT",
            body,
          });
          saved();
        } catch (e) {
          setError(errorMessage(e));
          setBusy(false);
        }
      }}
    >
      <label>
        Disciplina
        <Input name="discipline" maxLength={160} defaultValue={m.discipline} />
      </label>
      <label>
        Assunto
        <Input name="subject" maxLength={160} defaultValue={m.subject} />
      </label>
      <label>
        Tags separadas por vírgula
        <Input name="tags" maxLength={1000} defaultValue={m.tags.join(", ")} />
      </label>
      <Button size="sm" disabled={busy}>
        Salvar organização
      </Button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
