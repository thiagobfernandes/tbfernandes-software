"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { InlineNoteBody } from "@/features/knowledge/components/inline-note-body";
import { href, kindLabels, type Content } from "./library";
import { NoteFormDialog } from "@/features/knowledge/components/knowledge-form-dialogs";
import { useAppData } from "@/lib/sample-data/store";
import { remote } from "@/lib/api/remote-store";
import { apiFetch } from "@/lib/api/client";
import { env } from "@/lib/env";
import { errorMessage } from "@/lib/errors";
import {
  materialRoot,
  materialHref,
  type Reference,
  type NoteLink,
} from "./materials";
export function MaterialReferences({ note }: { note: string }) {
  const [refs, setRefs] = useState<Reference[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    if (env.dataSource !== "api") return;
    let live = true;
    apiFetch<Reference[]>(materialRoot + "/notes/" + note)
      .then((v) => live && setRefs(v))
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [note]);
  if (error) return <p role="alert">{error}</p>;
  return refs.length ? (
    <section className="mt-4">
      <h3 className="font-medium">Contextos de estudo</h3>
      {refs.map((r) => (
        <Link
          key={r.id + ":" + r.page}
          className="block py-1 text-sm underline"
          href={
            r.context
              ? href(r.course, r.context === "lesson" ? r.id : undefined)
              : materialHref(r.id, r.page)
          }
        >
          {r.title} ·{" "}
          {r.context
            ? kindLabels[r.context as Content["kind"]]
            : r.page
              ? "Página " + r.page
              : "Material inteiro"}
        </Link>
      ))}
    </section>
  ) : null;
}
export function MaterialNotes({
  id,
  page,
  links,
  reload,
  content = false,
  title,
  initialBody,
}: {
  id: string;
  page: number | null;
  links: NoteLink[];
  reload: () => Promise<void>;
  content?: boolean;
  title: string;
  initialBody?: string;
}) {
  const { notes } = useAppData();
  const [general, setGeneral] = useState(!page),
    [choice, setChoice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const target = general ? null : page;
  async function change(note: string, scope: number | null, remove = false) {
    setBusy(true);
    setError("");
    try {
      await remote.settled();
      await apiFetch(
        (content ? "/api/v1/course-library/content" : materialRoot) +
          "/" +
          id +
          "/links/" +
          note,
        {
          method: remove ? "DELETE" : "PUT",
          body: content ? undefined : { page: scope },
        },
      );
      await reload();
      setChoice("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const current = links.filter((l) => l.page === target);
  return (
    <div className="space-y-3 p-3">
      <h2 className="font-semibold">Anotações</h2>
      {page && (
        <Tabs
          value={general ? "all" : "page"}
          onValueChange={(scope) => setGeneral(scope === "all")}
        >
          <TabsList className="w-full" aria-label="Escopo das notas">
            <TabsTrigger value="page">Página {page}</TabsTrigger>
            <TabsTrigger value="all">Nota geral</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      <div className="flex flex-wrap items-start gap-2">
        <NoteFormDialog
          initialBody={initialBody}
          initialTitle={(title + (target ? " · Página " + target : "")).slice(
            0,
            160,
          )}
          trigger={
            <Button size="sm" disabled={busy}>
              Nova nota
            </Button>
          }
          onSaved={(n) => void change(n.id, target)}
        />
        <details className="text-sm">
          <summary className="cursor-pointer py-1.5">
            Vincular existente
          </summary>
          <select
            aria-label="Nota existente"
            className="my-1 w-full rounded border bg-background p-1"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">Selecionar nota</option>
            {notes
              .filter((n) => !current.some((link) => link.note === n.id))
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            disabled={!choice || busy}
            onClick={() => change(choice, target)}
          >
            Vincular
          </Button>
        </details>
      </div>
      {error && <p role="alert">{error}</p>}
      {current.map((l) => {
        const n = notes.find((n) => n.id === l.note);
        return (
          n && (
            <article className="space-y-2 border-t pt-3" key={n.id}>
              <Link
                className="font-medium underline"
                href={"/knowledge?note=" + n.id}
              >
                {n.title}
              </Link>
              <InlineNoteBody key={n.id} note={n} />
              <div className="flex flex-wrap gap-1">
                <NoteFormDialog
                  item={n}
                  trigger={
                    <Button size="sm" variant="outline">
                      Detalhes
                    </Button>
                  }
                />
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => change(n.id, target, true)}
                >
                  Desvincular
                </Button>
              </div>
            </article>
          )
        );
      })}
      {!current.length && (
        <p className="text-sm text-muted-foreground">Nenhuma nota vinculada.</p>
      )}
    </div>
  );
}

export function ContentNotes({
  id,
  title,
  initialBody,
}: {
  id: string;
  title: string;
  initialBody?: string;
}) {
  const [links, setLinks] = useState<NoteLink[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const path = "/api/v1/course-library/content/" + id + "/links";
  useEffect(() => {
    const abort = new AbortController();
    apiFetch<NoteLink[]>(path, { signal: abort.signal })
      .then((rows) => {
        if (!abort.signal.aborted) {
          setLinks(rows);
          setLoaded(true);
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorMessage(e));
      });
    return () => abort.abort();
  }, [path]);
  if (error) return <p role="alert">{error}</p>;
  if (!loaded) return <p role="status">Carregando notas…</p>;
  return (
    <MaterialNotes
      content
      title={title}
      initialBody={initialBody}
      id={id}
      page={null}
      links={links}
      reload={async () => setLinks(await apiFetch<NoteLink[]>(path))}
    />
  );
}
