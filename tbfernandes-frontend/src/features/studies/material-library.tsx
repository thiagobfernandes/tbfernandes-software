"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Library, Pencil, Plus, Presentation } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeading } from "@/components/shared/page-heading";
import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { ConfirmDelete } from "@/components/shared/confirm-delete";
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
  presentationKinds,
  type Material,
  type MaterialKind,
} from "./materials";
import { MaterialReader, PageImage } from "./material-reader";

const fieldClass = "h-9 w-full rounded-md border bg-background px-2 text-sm";

function useCourses() {
  const [courses, setCourses] = useState<Content[]>([]);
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
  return courses;
}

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
  const [editing, setEditing] = useState<Material>();
  const [adding, setAdding] = useState(false),
    [query, setQuery] = useState(""),
    [actionError, setActionError] = useState("");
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
  async function remove(material: Material) {
    setActionError("");
    try {
      await apiFetch(materialRoot + "/" + material.id, { method: "DELETE" });
      reload((n) => n + 1);
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }
  if (error)
    return (
      <PageContainer>
        <p role="alert" className="text-destructive">
          {error}
        </p>
        <Button className="w-fit" onClick={() => reload((n) => n + 1)}>
          Tentar novamente
        </Button>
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
        <Link
          className="underline"
          href={
            presentations
              ? "/studies?tab=presentations"
              : "/studies?tab=materials"
          }
        >
          Voltar à biblioteca
        </Link>
      </PageContainer>
    );
  const scoped = items.filter(
    (m) => !presentations || presentationKinds.includes(m.kind),
  );
  const term = query.trim().toLocaleLowerCase();
  const visible = scoped.filter((m) =>
    [m.title, m.description, m.discipline, m.subject, ...m.tags]
      .join(" ")
      .toLocaleLowerCase()
      .includes(term),
  );
  return (
    <PageContainer>
      <PageHeading
        title={presentations ? "Apresentações" : "Materiais de estudo"}
        actions={
          <Button onClick={() => setAdding((v) => !v)}>
            {adding ? (
              "Cancelar"
            ) : (
              <>
                <Plus />
                {presentations ? "Importar apresentação" : "Adicionar material"}
              </>
            )}
          </Button>
        }
      />
      {adding && <MaterialForm presentations={presentations} />}
      {scoped.length > 0 && (
        <Input
          type="search"
          aria-label="Buscar materiais"
          placeholder="Buscar por título, disciplina, assunto ou tag…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}
      {visible.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((m) => (
            <li
              key={m.id}
              className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/60"
            >
              <Link
                href={materialHref(m.id, null, presentations)}
                className="flex aspect-video items-center justify-center overflow-hidden border-b bg-muted"
                aria-label={"Abrir " + m.title}
              >
                {m.pages > 0 ? (
                  <PageImage
                    path={materialRoot + "/" + m.id + "/pages/1?thumbnail=1"}
                    page={1}
                  />
                ) : m.kind === "note" ? (
                  <FileText className="size-8 text-primary" aria-hidden />
                ) : (
                  <Library className="size-8 text-primary" aria-hidden />
                )}
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <Link
                  href={materialHref(m.id, null, presentations)}
                  className="line-clamp-2 font-semibold hover:text-primary"
                >
                  {m.title}
                </Link>
                {m.description && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {m.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1">
                  <Badge variant="secondary">{formats[m.kind]}</Badge>
                  {[m.discipline, m.subject, ...m.tags]
                    .filter(Boolean)
                    .map((label) => (
                      <Badge key={label} variant="outline">
                        {label}
                      </Badge>
                    ))}
                </div>
                <div className="mt-auto flex items-center gap-1 pt-2 text-xs text-muted-foreground">
                  <span className="mr-auto tabular-nums">
                    {m.pages > 0
                      ? `Página ${Math.min(m.lastPage, m.pages)} de ${m.pages}`
                      : ""}
                  </span>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Editar " + m.title}
                    title="Editar"
                    onClick={() => setEditing(m)}
                  >
                    <Pencil />
                  </Button>
                  <ConfirmDelete
                    noun={presentations ? "apresentação" : "material"}
                    name={m.title}
                    consequence="As notas vinculadas continuam em Conhecimento e as aulas que usavam o arquivo ficam sem ele."
                    onConfirm={() => void remove(m)}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!visible.length &&
        (query ? (
          <p className="text-muted-foreground">Nenhum material encontrado.</p>
        ) : (
          !adding && (
            <EmptyState
              icon={presentations ? Presentation : Library}
              title={
                presentations
                  ? "Nenhuma apresentação importada"
                  : "Sua biblioteca ainda está vazia"
              }
              description={
                presentations
                  ? "Importe um PDF de slides ou um arquivo PPTX para estudar página a página com notas."
                  : "Adicione PDFs, apresentações, imagens, links ou notas para estudar com anotações por página."
              }
              action={
                <Button onClick={() => setAdding(true)}>
                  <Plus />
                  {presentations
                    ? "Importar apresentação"
                    : "Adicionar material"}
                </Button>
              }
            />
          )
        ))}
      {editing && (
        <MaterialDetailsDialog
          material={editing}
          close={() => setEditing(undefined)}
          saved={() => {
            setEditing(undefined);
            reload((n) => n + 1);
          }}
        />
      )}
    </PageContainer>
  );
}

function MaterialForm({ presentations }: { presentations: boolean }) {
  const [clientId] = useState(uuidv7);
  const { notes } = useAppData();
  const router = useRouter();
  const courses = useCourses();
  const [kind, setKind] = useState<MaterialKind>(
      presentations ? "slides" : "pdf",
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2"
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
      <FormField id="material-title" label="Título" required>
        <Input id="material-title" name="title" maxLength={200} required />
      </FormField>
      <FormField id="material-kind" label="Tipo">
        <select
          id="material-kind"
          className={fieldClass}
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as MaterialKind)}
        >
          {Object.entries(formats)
            .filter(
              ([key]) =>
                !presentations ||
                presentationKinds.includes(key as MaterialKind),
            )
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
      </FormField>
      {kind === "note" ? (
        <FormField
          id="material-note"
          label="Nota existente"
          required
          className="sm:col-span-2"
        >
          <select
            id="material-note"
            name="note"
            required
            className={fieldClass}
            defaultValue=""
          >
            <option value="">Selecionar nota</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </select>
        </FormField>
      ) : kind === "link" ? (
        <FormField
          id="material-url"
          label="Endereço do material"
          required
          className="sm:col-span-2"
        >
          <Input id="material-url" name="url" type="url" required />
        </FormField>
      ) : (
        <FormField
          id="material-file"
          label="Arquivo"
          hint="Até 9 MB e 200 páginas."
          required
          className="sm:col-span-2"
        >
          <Input
            id="material-file"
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
        </FormField>
      )}
      <FormField id="material-discipline" label="Disciplina">
        <Input id="material-discipline" name="discipline" maxLength={160} />
      </FormField>
      <FormField id="material-subject" label="Assunto">
        <Input id="material-subject" name="subject" maxLength={160} />
      </FormField>
      <FormField id="material-tags" label="Tags" hint="Separadas por vírgula.">
        <Input id="material-tags" name="tags" maxLength={1000} />
      </FormField>
      <FormField id="material-course" label="Curso">
        <select id="material-course" className={fieldClass} name="course">
          <option value="">Sem curso</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </FormField>
      <FormField
        id="material-description"
        label="Descrição"
        className="sm:col-span-2"
      >
        <Textarea
          id="material-description"
          name="description"
          maxLength={4000}
        />
      </FormField>
      {error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {error}
        </p>
      )}
      <Button disabled={busy} className="w-fit">
        {busy ? "Preparando material…" : "Salvar material"}
      </Button>
    </form>
  );
}

function MaterialDetailsDialog({
  material: m,
  close,
  saved,
}: {
  material: Material;
  close: () => void;
  saved: () => void;
}) {
  const courses = useCourses();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar material</DialogTitle>
          <DialogDescription>
            O arquivo original e as notas vinculadas são preservados.
          </DialogDescription>
        </DialogHeader>
        <form
          id="material-details"
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const values = Object.fromEntries(new FormData(e.currentTarget));
            setBusy(true);
            setError("");
            try {
              await apiFetch(materialRoot + "/" + m.id, {
                method: "PUT",
                body: { ...values, course: values.course || null },
              });
              saved();
            } catch (e) {
              setError(errorMessage(e));
              setBusy(false);
            }
          }}
        >
          <FormField id="edit-title" label="Título" required>
            <Input
              id="edit-title"
              name="title"
              maxLength={200}
              required
              defaultValue={m.title}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="edit-discipline" label="Disciplina">
              <Input
                id="edit-discipline"
                name="discipline"
                maxLength={160}
                defaultValue={m.discipline}
              />
            </FormField>
            <FormField id="edit-subject" label="Assunto">
              <Input
                id="edit-subject"
                name="subject"
                maxLength={160}
                defaultValue={m.subject}
              />
            </FormField>
          </div>
          <FormField id="edit-tags" label="Tags" hint="Separadas por vírgula.">
            <Input
              id="edit-tags"
              name="tags"
              maxLength={1000}
              defaultValue={m.tags.join(", ")}
            />
          </FormField>
          <FormField id="edit-course" label="Curso">
            <select
              id="edit-course"
              className={fieldClass}
              name="course"
              defaultValue={m.course ?? ""}
              key={courses.length}
            >
              <option value="">Sem curso</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="edit-description" label="Descrição">
            <Textarea
              id="edit-description"
              name="description"
              maxLength={4000}
              defaultValue={m.description}
            />
          </FormField>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button form="material-details" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
