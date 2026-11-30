import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/errors";
import { type Content, libraryApi } from "./library";

export function Exercise({ item, active }: { item: Content; active: boolean }) {
  const [answer, setAnswer] = useState("");
  const elapsed = useRef(0);
  const started = useRef<number | null>(null);
  useEffect(() => {
    if (!active) return;
    started.current = performance.now();
    return () => {
      if (started.current !== null)
        elapsed.current += performance.now() - started.current;
      started.current = null;
    };
  }, [active]);
  const [id, setId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await libraryApi.attempt(
        item.id,
        id,
        answer,
        Math.min(
          86400,
          Math.floor(
            (elapsed.current +
              (started.current === null
                ? 0
                : performance.now() - started.current)) /
              1000,
          ),
        ),
      );
      setFeedback(
        (result.correct ? "Resposta correta. " : "Tente outra vez. ") +
          (result.explanation ?? ""),
      );
      setId(crypto.randomUUID());
      elapsed.current = 0;
      if (started.current !== null) started.current = performance.now();
    } catch (error) {
      setFeedback(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <fieldset className="space-y-2" disabled={busy}>
        <legend className="mb-2">{item.metadata.description}</legend>
        {item.metadata.choices ? (
          item.metadata.choices.map((choice) => (
            <label
              key={choice}
              className="flex items-center gap-2 rounded-lg border p-3"
            >
              <input
                type="radio"
                name={item.id}
                value={choice}
                checked={answer === choice}
                onChange={() => setAnswer(choice)}
              />
              {choice}
            </label>
          ))
        ) : (
          <Input
            aria-label="Resposta numérica"
            inputMode="decimal"
            value={answer}
            maxLength={200}
            onChange={(event) => setAnswer(event.target.value)}
            required
          />
        )}
      </fieldset>
      <Button disabled={busy || !answer.trim()}>
        {busy ? "Verificando…" : "Verificar resposta"}
      </Button>
      {item.metadata.hint && (
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Ver dica
          </summary>
          <p>{item.metadata.hint}</p>
        </details>
      )}
      <p role="status">{feedback}</p>
    </form>
  );
}
