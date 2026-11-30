import { ContentNotes } from "./material-notes";
import { remote } from "@/lib/api/remote-store";
import { useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { errorMessage } from "@/lib/errors";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BookOpenText, Sparkles } from "lucide-react";
import { Markdown } from "@/components/shared/markdown";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dataActions, useAppData } from "@/lib/sample-data/store";
import { type Content } from "./library";

export function StudyNotes({
  lesson,
  position,
  video,
  contexts,
}: {
  lesson: Content;
  position: number;
  video?: Content;
  contexts: Content[];
}) {
  const [context, setContext] = useState(lesson.id);
  const [revision, refresh] = useState(0);
  const [prompt, setPrompt] = useState("");
  const { notes } = useAppData();
  const tag = "aula-" + lesson.id.replaceAll("-", "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  async function ask() {
    setBusy(true);
    setFeedback("");
    try {
      const { text } = await apiFetch<{ text: string }>(
        "/api/v1/assistant/questions",
        {
          method: "POST",
          body: {
            question:
              "Estou estudando " +
              lesson.title +
              ". " +
              lesson.metadata.description +
              " Minha dúvida: " +
              prompt.trim(),
          },
        },
      );
      await save(prompt.trim() + "\n\n" + text, true);
    } catch (error) {
      setFeedback(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function save(body: string, isQuestion: boolean) {
    const stamp = video
      ? " · " +
        Math.floor(position / 60) +
        ":" +
        String(position % 60).padStart(2, "0")
      : "";
    const today = new Date().toISOString().slice(0, 10);
    const note = dataActions.create("notes", {
      title: lesson.title + stamp,
      body: video?.metadata.url
        ? body +
          "\n\n[Retomar vídeo em " +
          position +
          " s](" +
          video.metadata.url +
          "&t=" +
          position +
          "s)"
        : body,
      createdAt: today,
      updatedAt: today,
      projectIds: [],
      taskIds: [],
      tags: [tag, ...(isQuestion ? ["dúvida"] : [])],
    });
    try {
      await remote.settled();
      await apiFetch(
        "/api/v1/course-library/content/" + lesson.id + "/links/" + note.id,
        { method: "PUT" },
      );
      if (isQuestion) setPrompt("");
      refresh((n) => n + 1);
    } catch (e) {
      setFeedback(errorMessage(e));
    }
  }
  const related = notes.filter((note) => note.tags.includes(tag));
  function history(isQuestion: boolean) {
    return related
      .filter((note) => note.tags.includes("dúvida") === isQuestion)
      .slice()
      .reverse()
      .map((note) => (
        <article key={note.id} className="space-y-1 border-t px-3 py-2 text-sm">
          <h3 className="font-medium">{note.title}</h3>
          <Markdown className="break-words">{note.body}</Markdown>
        </article>
      ));
  }
  return (
    <Tabs defaultValue="notes" className="h-full min-h-0 gap-0">
      <div className="shrink-0 border-b px-2 py-1">
        <TabsList aria-label="Ferramentas da aula" className="w-full">
          <TabsTrigger value="notes">
            <BookOpenText />
            Caderno
          </TabsTrigger>
          <TabsTrigger value="tutor">
            <Sparkles />
            Tutor IA
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent
        value="notes"
        className="flex min-h-0 flex-col overflow-y-auto"
      >
        <label className="grid gap-1 border-b p-3 text-xs text-muted-foreground">
          Contexto
          <select
            className="rounded border bg-background p-1 text-foreground"
            value={context}
            onChange={(e) => setContext(e.target.value)}
          >
            {contexts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <ContentNotes
          key={context + revision}
          id={context}
          title={contexts.find((c) => c.id === context)?.title ?? lesson.title}
          initialBody={
            context === lesson.id &&
            video?.metadata.embedProvider === "youtube" &&
            video.metadata.url
              ? "[Retomar vídeo em " +
                position +
                " s](" +
                video.metadata.url +
                "&t=" +
                position +
                "s)"
              : undefined
          }
        />
      </TabsContent>
      <TabsContent value="tutor" className="flex min-h-0 flex-col">
        <section
          aria-label="Histórico de dúvidas"
          className="min-h-0 flex-1 overflow-auto"
        >
          {related.some((note) => note.tags.includes("dúvida")) ? (
            history(true)
          ) : (
            <p className="p-3 text-sm text-muted-foreground">
              Suas dúvidas sobre esta aula aparecerão aqui.
            </p>
          )}
        </section>
        <div className="space-y-2 border-t p-3">
          <Textarea
            aria-label="Dúvida para o tutor"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Qual é a sua dúvida?"
            maxLength={5000}
            disabled={busy}
          />
          {feedback && <p role="alert">{feedback}</p>}
          <div className="flex flex-wrap gap-1">
            <Button size="sm" onClick={ask} disabled={busy || !prompt.trim()}>
              {busy ? "Consultando…" : "Perguntar"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy || !prompt.trim()}
              onClick={() => save(prompt.trim(), true)}
            >
              Salvar dúvida
            </Button>
          </div>
          <Link href="/assistant" className="text-xs underline">
            Abrir assistente
          </Link>
        </div>
      </TabsContent>
    </Tabs>
  );
}
