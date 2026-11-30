"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeTextarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { dataActions } from "@/lib/sample-data/store";
import { currentDay } from "@/lib/today";
import type { Note } from "../types/knowledge";

// Drafts survive panel unmounts and failed requests. Only unsaved text stays in memory.
const drafts = new Map<string, { body: string }>();

// Keep each pending edit tied to its note while the reader switches pages.
export function InlineNoteBody({ note }: { note: Note }) {
  const [draft, setDraft] = useState<string>(
    () => drafts.get(note.id)?.body ?? note.body,
  );
  const [status, setStatus] = useState(() =>
    drafts.has(note.id) ? "Rascunho recuperado" : "",
  );
  const pending = useRef<string | undefined>(drafts.get(note.id)?.body);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const revision = useRef(0);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const body = pending.current;
    if (body === undefined) return;
    const snapshot = drafts.get(note.id);
    const version = ++revision.current;
    pending.current = undefined;
    setStatus("Salvando…");
    try {
      await dataActions.update("notes", note.id, {
        body,
        updatedAt: currentDay(),
      });
      if (version === revision.current) {
        setStatus("Salvo");
        if (drafts.get(note.id) === snapshot) drafts.delete(note.id);
      }
    } catch {
      if (version === revision.current) {
        pending.current = body;
        setStatus("Falha ao salvar");
      }
    }
  }, [note.id]);
  useEffect(
    () => () => {
      void flush();
    },
    [flush],
  );
  return (
    <div>
      <CodeTextarea
        aria-label={"Conteúdo de " + note.title}
        maxLength={20000}
        value={status && status !== "Salvo" ? draft : note.body}
        onBlur={() => void flush()}
        onChange={(e) => {
          revision.current++;
          drafts.set(note.id, { body: e.target.value });
          pending.current = e.target.value;
          setDraft(e.target.value);
          setStatus("Alterações não salvas");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void flush(), 650);
        }}
        className="min-h-32 resize-y"
      />
      <span role="status" className="text-xs text-muted-foreground">
        {status}
      </span>
      {(status === "Falha ao salvar" || status === "Rascunho recuperado") && (
        <Button size="sm" variant="ghost" onClick={() => void flush()}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
