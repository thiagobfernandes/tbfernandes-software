"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  PanelLeft,
  PanelRight,
  Presentation,
  RectangleHorizontal,
  ZoomIn,
  ZoomOut,
  Download,
  RotateCw,
  X,
} from "lucide-react";
import { useCompactWorkspaceSidebar } from "@/components/layout/sidebar-state";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/shared/markdown";
import { useAppData } from "@/lib/sample-data/store";
import { apiFetch, apiBlob } from "@/lib/api/client";
import { env } from "@/lib/env";
import { errorMessage } from "@/lib/errors";
import { MaterialNotes } from "./material-notes";
import {
  materialRoot,
  materialHref,
  type Material,
  type NoteLink,
} from "./materials";
import { PanelDivider } from "./panel-divider";
import { usePanelWidth } from "./panel-width";
import styles from "./material-reader.module.css";
export function PageImage({
  path,
  page,
  zoom = 100,
}: {
  path: string;
  page: number;
  zoom?: number;
}) {
  const [ratio, setRatio] = useState<number>();
  const anchor = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(!path.includes("thumbnail"));
  useEffect(() => {
    if (!anchor.current || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, [visible]);
  const [url, setUrl] = useState(""),
    [failed, setFailed] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!env.desktopToken || !visible) return;
    const ctrl = new AbortController();
    let object = "";
    apiBlob(path, { signal: ctrl.signal })
      .then((blob) => {
        if (!ctrl.signal.aborted) {
          object = URL.createObjectURL(blob);
          setUrl(object);
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => {
      ctrl.abort();
      if (object) URL.revokeObjectURL(object);
    };
  }, [path, visible, attempt]);
  if (!visible)
    return (
      <span ref={anchor} className="block aspect-video bg-muted" aria-hidden />
    );
  if (failed)
    return (
      <span className="flex flex-col items-center justify-center gap-2 p-4 text-xs text-muted-foreground">
        Prévia indisponível
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={(event) => {
            event.stopPropagation();
            setFailed(false);
            setUrl("");
            setAttempt((n) => n + 1);
          }}
        >
          <RotateCw /> Tentar novamente
        </Button>
      </span>
    );
  const src = env.desktopToken
    ? url
    : env.apiUrl +
      path +
      (attempt ? (path.includes("?") ? "&" : "?") + "retry=" + attempt : "");
  // Page previews use authenticated API URLs and keep their original aspect ratio.
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- session-protected previews cannot use the image optimizer.
    <img
      src={src}
      loading="lazy"
      alt={"Página " + page}
      onLoad={(event) => {
        const img = event.currentTarget;
        if (img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
      }}
      style={{
        width:
          ratio && !path.includes("thumbnail")
            ? `calc(min(100cqw, ${ratio * 100}cqh) * ${zoom / 100})`
            : zoom + "%",
        maxWidth: "none",
      }}
      onError={() => setFailed(true)}
    />
  ) : (
    <span role="status" className="text-xs">
      Carregando página…
    </span>
  );
}
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 799px)");
    const sync = () => setNarrow(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return narrow;
}
export function MaterialReader({
  material: m,
  presentations = false,
  initialPage,
}: {
  material: Material;
  presentations?: boolean;
  initialPage: number;
}) {
  useCompactWorkspaceSidebar();
  const root = materialRoot + "/" + m.id,
    container = useRef<HTMLDivElement>(null);
  const page = Math.min(
    m.pages || 1,
    Math.max(1, Math.trunc(initialPage) || m.lastPage),
  );
  const [left, setLeft] = useState(true),
    [right, setRight] = useState(true),
    [show, setShow] = useState(false);
  const [lw, setLw] = usePanelWidth("slides-navigation", 154),
    [rw, setRw] = usePanelWidth("slides-notes", 300),
    [zoom, setZoom] = useState(100);
  const [links, setLinks] = useState<NoteLink[]>([]),
    [error, setError] = useState("");
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [revision, retryNotes] = useState(0);
  const [mobile, setMobile] = useState<"left" | "right" | "center">("center");
  const narrow = useNarrow();
  const queue = useRef(Promise.resolve());
  const activeThumb = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeThumb.current?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [page, left]);
  const { notes } = useAppData();
  const reload = useCallback(
    async () => setLinks(await apiFetch<NoteLink[]>(root + "/links")),
    [root],
  );
  useEffect(() => {
    const abort = new AbortController();
    apiFetch<NoteLink[]>(root + "/links", { signal: abort.signal })
      .then((rows) => {
        if (!abort.signal.aborted) {
          setLinks(rows);
          setNotesLoaded(true);
          setNotesError("");
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) setNotesError(errorMessage(e));
      });
    return () => abort.abort();
  }, [root, revision]);
  useEffect(() => {
    if (!m.pages) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      queue.current = queue.current
        .then(async () => {
          await apiFetch(root + "/progress", {
            method: "PUT",
            body: { page },
            keepalive: true,
          });
        })
        .catch((e) => {
          if (!cancelled) setError(errorMessage(e));
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [root, page, m.pages]);
  const go = useCallback(
    (next: number) => {
      if (next >= 1 && next <= m.pages)
        window.history.replaceState(
          null,
          "",
          materialHref(m.id, next, presentations),
        );
    },
    [m.id, m.pages, presentations],
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement)?.closest(
          "input,select,textarea,[contenteditable=true],[role=dialog],[role=tablist],[role=separator],[role=menu]",
        ) ||
        document.querySelector('[role="dialog"]') ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (
        [
          "ArrowRight",
          "PageDown",
          "ArrowLeft",
          "PageUp",
          "Home",
          "End",
        ].includes(e.key)
      ) {
        e.preventDefault();
        go(
          e.key === "Home"
            ? 1
            : e.key === "End"
              ? m.pages
              : page + (["ArrowRight", "PageDown"].includes(e.key) ? 1 : -1),
        );
      }
      if (e.key === " " && show) {
        e.preventDefault();
        go(page + 1);
      }
      if (e.key === "Escape") setShow(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, page, m.pages, show]);
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setShow(false);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function present(on: boolean) {
    setShow(on);
    try {
      if (on && !document.fullscreenElement)
        await container.current?.requestFullscreen();
      if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch {
      /* The presentation still works inside the window without fullscreen. */
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await container.current?.requestFullscreen();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  async function download() {
    try {
      const blob = await apiBlob(root + "/original");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = m.filename || m.title;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  const preview = (n: number, scale = 100, thumbnail = false) => (
    <PageImage
      key={n}
      path={root + "/pages/" + n + (thumbnail ? "?thumbnail=1" : "")}
      page={n}
      zoom={scale}
    />
  );
  const tool = (
    label: string,
    icon: React.ReactNode,
    click: () => void,
    pressed?: boolean,
    disabled = false,
  ) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={click}
      aria-pressed={pressed}
      disabled={disabled}
    >
      {icon}
    </Button>
  );
  return (
    <div
      ref={container}
      className={styles.reader}
      data-study-workspace
      data-presenting={show}
      data-mobile-panel={show ? "center" : mobile}
    >
      {show && (
        <div className={styles.presenterBar}>
          <span className="text-xs tabular-nums">
            {page} / {m.pages}
          </span>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Sair da apresentação"
            title="Sair da apresentação (Esc)"
            onClick={() => present(false)}
          >
            <X />
          </Button>
        </div>
      )}
      <header
        hidden={show}
        className="flex flex-wrap items-center gap-1 border-b px-2 py-1"
      >
        <Link
          className="mr-2 text-sm underline"
          href={
            presentations
              ? "/studies?tab=presentations"
              : "/studies?tab=materials"
          }
        >
          {presentations ? "Apresentações" : "Materiais"}
        </Link>
        <strong className="mr-auto truncate">{m.title}</strong>
        {!show && (
          <>
            {!!m.pages &&
              tool(
                "Miniaturas",
                <PanelLeft />,
                () => {
                  if (narrow) {
                    setLeft(true);
                    setMobile(mobile === "left" ? "center" : "left");
                  } else setLeft(!left);
                },
                narrow ? mobile === "left" : left,
              )}
            {tool(
              "Anotações",
              <PanelRight />,
              () => {
                if (narrow) {
                  setRight(true);
                  setMobile(mobile === "right" ? "center" : "right");
                } else setRight(!right);
              },
              narrow ? mobile === "right" : right,
            )}
          </>
        )}
        {!!m.pages && (
          <>
            {tool(
              "Página anterior",
              <ChevronLeft />,
              () => go(page - 1),
              undefined,
              page === 1,
            )}
            <span className="text-xs tabular-nums">
              {page} / {m.pages}
            </span>
            {tool(
              "Próxima página",
              <ChevronRight />,
              () => go(page + 1),
              undefined,
              page === m.pages,
            )}
            {tool(
              "Reduzir zoom",
              <ZoomOut />,
              () => setZoom((v) => v - 25),
              undefined,
              zoom <= 50,
            )}
            <span className="text-xs">{zoom}%</span>
            {tool(
              "Ampliar zoom",
              <ZoomIn />,
              () => setZoom((v) => v + 25),
              undefined,
              zoom >= 300,
            )}
            {tool("Ajustar ao espaço", <RectangleHorizontal />, () =>
              setZoom(100),
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Modo apresentação"
              title="Modo apresentação"
              aria-pressed={show}
              onClick={() => present(!show)}
            >
              <Presentation />
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Tela cheia"
          title="Tela cheia"
          onClick={fullscreen}
        >
          <Maximize />
        </Button>
        {m.filename && tool("Baixar original", <Download />, download)}
      </header>
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 border-b bg-destructive/10 px-3 py-1.5 text-sm text-destructive"
        >
          <span className="mr-auto">{error}</span>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Fechar aviso"
            onClick={() => setError("")}
          >
            <X />
          </Button>
        </div>
      )}
      <div className={styles.panels}>
        {!show && left && m.pages > 0 && (
          <>
            <aside
              className={styles.side}
              style={{ width: lw }}
              aria-label="Miniaturas"
              data-panel="left"
            >
              {Array.from({ length: m.pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  ref={n === page ? activeThumb : undefined}
                  className={
                    "block w-full border-b p-2 text-left text-xs " +
                    (n === page ? "bg-primary/10 text-primary" : "")
                  }
                  aria-current={page === n ? "page" : undefined}
                  onClick={() => {
                    go(n);
                    setMobile("center");
                  }}
                >
                  {preview(n, 100, true)}
                  {n}
                  {links.some((l) => l.page === n) ? " · Com notas" : ""}
                </button>
              ))}
            </aside>
            <PanelDivider
              className={styles.divider}
              name="Largura das miniaturas"
              width={lw}
              resize={setLw}
            />
          </>
        )}
        <section
          aria-label="Conteúdo do material"
          data-fit={zoom === 100}
          className={styles.canvas}
          onClick={
            show
              ? (event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  go(
                    event.clientX - box.left < box.width / 3
                      ? page - 1
                      : page + 1,
                  );
                }
              : undefined
          }
        >
          {m.pages ? (
            preview(page, show ? 100 : zoom)
          ) : (
            <div className="space-y-3 p-6">
              <h2 className="text-xl font-semibold">{m.title}</h2>
              <p>{m.description}</p>
              {m.url && (
                <a
                  className="underline"
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir link externo
                </a>
              )}
              {m.kind === "note" &&
                links
                  .filter((l) => !l.page)
                  .map((l) => {
                    const n = notes.find((n) => n.id === l.note);
                    return (
                      n && (
                        <article key={n.id}>
                          <Link
                            href={"/knowledge?note=" + n.id}
                            className="underline"
                          >
                            {n.title}
                          </Link>
                          <Markdown>{n.body}</Markdown>
                        </article>
                      )
                    );
                  })}
            </div>
          )}
        </section>
        {!show && right && (
          <>
            <PanelDivider
              className={styles.divider}
              name="Largura das anotações"
              width={rw}
              resize={setRw}
              reverse
            />
            <aside
              className={styles.side}
              style={{ width: rw }}
              aria-label="Anotações do material"
              data-panel="right"
            >
              {notesError ? (
                <div role="alert" className="space-y-2 p-3">
                  {notesError}
                  <Button size="sm" onClick={() => retryNotes((n) => n + 1)}>
                    Tentar novamente
                  </Button>
                </div>
              ) : !notesLoaded ? (
                <p role="status" className="p-3">
                  Carregando anotações…
                </p>
              ) : (
                <MaterialNotes
                  title={m.title}
                  id={m.id}
                  page={m.pages ? page : null}
                  links={links}
                  reload={reload}
                />
              )}
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
