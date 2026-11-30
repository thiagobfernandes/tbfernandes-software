import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useCompactWorkspaceSidebar } from "@/components/layout/sidebar-state";
import {
  ListTree,
  NotebookPen,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PanelDivider } from "./panel-divider";
import { usePanelWidth } from "./panel-width";
import styles from "./lesson-workspace.module.css";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";
import { children, href, lessons, libraryApi, type Content } from "./library";
import { LessonTree } from "./lesson-tree";
import { LessonResources } from "./lesson-resources";
import { StudyNotes } from "./study-notes";

function useSession(lesson: Content) {
  const seconds = useRef(0);
  const session = useRef("");
  const [done, setDone] = useState(lesson.completed);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    session.current = crypto.randomUUID();
    let last = performance.now();
    let total = 0;
    function tick() {
      const now = performance.now();
      if (!document.hidden) total += Math.min(now - last, 5000);
      last = now;
      seconds.current = Math.floor(total / 1000);
    }
    function write() {
      void libraryApi
        .visit(lesson.id, session.current, seconds.current)
        .catch((error) => toast.error(errorMessage(error)));
    }
    write();
    const timer = window.setInterval(tick, 1000);
    const checkpoint = window.setInterval(write, 15000);
    window.addEventListener("pagehide", write);
    return () => {
      clearInterval(timer);
      clearInterval(checkpoint);
      window.removeEventListener("pagehide", write);
      tick();
      write();
    };
  }, [lesson.id]);
  async function complete() {
    setSaving(true);
    try {
      await libraryApi.visit(lesson.id, session.current, seconds.current, true);
      setDone(true);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  return { done, saving, complete };
}
type LessonProps = { items: Content[]; course: Content; lesson: Content };
export function LessonView(props: LessonProps) {
  useCompactWorkspaceSidebar();
  const [width, setWidth] = usePanelWidth("course-navigation", 260);
  const [tree, setTree] = useState(true);
  const [mobileTree, setMobileTree] = useState(false);
  const [notes, setNotes] = useState(true);
  const [mobileNotes, setMobileNotes] = useState(false);
  const [focus, setFocus] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  const wideWorkspace = () => (workspace.current?.clientWidth ?? 0) >= 960;
  const [notesWidth, setNotesWidth] = usePanelWidth("course-notes", 300);
  function toggleTree() {
    if (wideWorkspace()) setTree(focus || !tree);
    else {
      setMobileTree(focus || !mobileTree);
      setMobileNotes(false);
    }
    setFocus(false);
  }
  const treeVisible = !focus && tree;
  const mobileVisible = !focus && mobileTree;
  const notesVisible = !focus && notes;
  const { lesson, course, items } = props;
  const topic = items.find((item) => item.id === lesson.parent);
  const unit = items.find((item) => item.id === topic?.parent);
  const [completed, setCompleted] = useState<Set<string>>(() => new Set());
  return (
    <div
      ref={workspace}
      className={styles.workspace}
      data-study-workspace
      data-tree={treeVisible}
      data-notes={notesVisible}
      data-mobile-panel={
        mobileVisible ? "tree" : !focus && mobileNotes ? "notes" : "content"
      }
      style={
        {
          "--tree-width": width + "px",
          "--notes-width": notesWidth + "px",
        } as React.CSSProperties
      }
    >
      <header className={styles.toolbar}>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link className="font-medium hover:underline" href={href(course.id)}>
            {course.title}
          </Link>
          {unit && (
            <>
              <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
              <span className="truncate text-muted-foreground">
                {unit.title}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={toggleTree}
            aria-controls="lesson-course-tree"
          >
            <ListTree />
            Aulas
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-controls="lesson-notebook"
            onClick={() => {
              setFocus(false);
              if (wideWorkspace()) setNotes(!notesVisible);
              else setMobileNotes(focus || !mobileNotes);
              setMobileTree(false);
            }}
          >
            <NotebookPen />
            Caderno
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={focus}
            onClick={() => setFocus(!focus)}
          >
            {focus ? <Minimize2 /> : <Maximize2 />}Foco
          </Button>
        </div>
      </header>
      <aside id="lesson-course-tree" className={styles.tree}>
        <LessonTree
          items={items}
          course={course}
          lesson={lesson}
          completed={completed}
          onChoose={() => setMobileTree(false)}
        />
        {treeVisible && (
          <PanelDivider
            className={styles.divider}
            name="Largura da navegação do curso"
            min={200}
            max={360}
            width={width}
            resize={setWidth}
          />
        )}
      </aside>
      <LessonContent
        key={lesson.id}
        {...props}
        notesDivider={
          <PanelDivider
            className={styles.notesDivider}
            name="Largura do caderno"
            reverse
            min={220}
            max={440}
            width={notesWidth}
            resize={setNotesWidth}
          />
        }
        onComplete={() =>
          setCompleted((current) => new Set(current).add(lesson.id))
        }
      />
    </div>
  );
}
function LessonContent({
  items,
  course,
  lesson,
  onComplete,
  notesDivider,
}: LessonProps & {
  onComplete: () => void;
  notesDivider: React.ReactNode;
}) {
  const topic = items.find((i) => i.id === lesson.parent);
  const unit = items.find((i) => i.id === topic?.parent);
  const contexts = [lesson, topic, unit, course].filter(
    (c): c is Content => !!c,
  );
  const resources = children(items, lesson.id);
  const video = resources.find((item) => item.kind === "video");
  const [position, setPosition] = useState(video?.position ?? 0);
  const { done, saving, complete } = useSession(lesson);
  const ordered = lessons(items, course.id);
  const index = ordered.findIndex((item) => item.id === lesson.id);
  const prerequisite = ordered.find(
    (item) => item.key === lesson.metadata.prerequisite,
  );
  return (
    <>
      <section aria-label="Conteúdo da aula" className={styles.content}>
        <header className="border-b px-4 py-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {lesson.title}
          </h1>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">
            {lesson.metadata.description}
          </p>
          {prerequisite && (
            <Link
              href={href(course.id, prerequisite.id)}
              className="mb-2 block w-fit text-xs text-muted-foreground underline"
            >
              Pré-requisito · {prerequisite.title}
            </Link>
          )}
        </header>
        <LessonResources resources={resources} onPosition={setPosition} />
        <nav
          aria-label="Sequência de aulas"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2"
        >
          <span className="text-xs text-muted-foreground tabular-nums">
            Aula {index + 1} de {ordered.length}
          </span>
          <div className="flex items-center gap-1">
            {ordered[index - 1] && (
              <Button asChild size="icon-sm" variant="ghost">
                <Link
                  aria-label="Aula anterior"
                  href={href(course.id, ordered[index - 1].id)}
                >
                  <ChevronLeft />
                </Link>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() =>
                void complete().then((success) => {
                  if (success) onComplete();
                })
              }
              disabled={done || saving}
            >
              {done ? "Aula concluída" : "Concluir aula"}
            </Button>
            {ordered[index + 1] && (
              <Button asChild size="icon-sm" variant="ghost">
                <Link
                  aria-label="Próxima aula"
                  href={href(course.id, ordered[index + 1].id)}
                >
                  <ChevronRight />
                </Link>
              </Button>
            )}
          </div>
        </nav>
      </section>
      <div id="lesson-notebook" className={styles.notebook}>
        {notesDivider}
        <StudyNotes
          contexts={contexts}
          lesson={lesson}
          position={position}
          video={video}
        />
      </div>
    </>
  );
}
