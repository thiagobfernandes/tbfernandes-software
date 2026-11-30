import { useRef, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Link from "next/link";
import { Markdown } from "@/components/shared/markdown";
import { materialHref } from "./materials";
import { Exercise } from "./exercise";
import { MathFormula } from "./math-formula";
import { YoutubePlayer } from "./youtube-player";
import { errorMessage } from "@/lib/errors";
import { libraryApi, kindLabels, type Content } from "./library";

const labels = {
  ...kindLabels,
  video: "Videoaula",
  article: "Leitura",
  exercise: "Exercícios",
  external_resource: "Materiais",
};

export function LessonResources({
  resources,
  onPosition,
}: {
  resources: Content[];
  onPosition: (seconds: number) => void;
}) {
  const [active, setActive] = useState(
    resources.find((item) => item.kind === "video")?.id ?? resources[0]?.id,
  );
  const [positions, setPositions] = useState<Record<string, number>>({});
  if (!resources.length)
    return (
      <p className="py-5 text-muted-foreground">
        Esta aula ainda não tem recursos.
      </p>
    );
  return (
    <Tabs
      value={active}
      onValueChange={setActive}
      className="min-h-0 min-w-0 gap-0 overflow-hidden"
    >
      <div className="shrink-0 overflow-x-auto border-b px-2">
        <TabsList
          aria-label="Recursos em ordem de estudo"
          className="h-10 justify-start gap-1 rounded-none bg-transparent p-0"
        >
          {resources.map((item) => (
            <TabsTrigger
              value={item.id}
              key={item.id}
              className="rounded-none border-0 border-b-2 border-transparent px-2.5 data-[state=active]:border-primary data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
            >
              {resources.filter((other) => other.kind === item.kind).length > 1
                ? item.title
                : labels[item.kind]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {resources.map((item) => (
        <TabsContent
          key={item.id}
          value={item.id}
          forceMount
          hidden={active !== item.id}
          className="min-h-0 space-y-3 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-3 [overflow-wrap:anywhere]"
        >
          <h2 className="text-lg font-semibold">{item.title}</h2>
          <ResourceBody
            item={item}
            active={active === item.id}
            position={positions[item.id] ?? item.position}
            onPosition={(seconds) => {
              onPosition(seconds);
              setPositions((current) => ({ ...current, [item.id]: seconds }));
            }}
          />
          {item.metadata.transcript && (
            <details>
              <summary className="cursor-pointer py-2 text-sm font-medium">
                Transcrição
              </summary>
              <p className="max-w-prose leading-relaxed whitespace-pre-line">
                {item.metadata.transcript}
              </p>
            </details>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

type ResourceProps = {
  item: Content;
  active: boolean;
  position: number;
  onPosition: (seconds: number) => void;
};

function Reading({ item }: ResourceProps) {
  return (
    <>
      <Markdown>{item.metadata.description}</Markdown>
      {item.metadata.formula && <MathFormula tex={item.metadata.formula} />}
      {item.metadata.material && (
        <Link className="underline" href={materialHref(item.metadata.material)}>
          Abrir material no leitor
        </Link>
      )}
      {item.metadata.url && (
        <a
          className="text-sm underline"
          href={item.metadata.url}
          target="_blank"
          rel="noreferrer"
        >
          Abrir material original ↗
        </a>
      )}
    </>
  );
}
function Video({ item, active, position, onPosition }: ResourceProps) {
  if (!active) return null;
  if (item.metadata.embedProvider === "youtube")
    return (
      <YoutubePlayer
        item={item}
        initialPosition={position}
        onPosition={onPosition}
      />
    );
  return (
    <>
      <NativeVideo
        item={item}
        initialPosition={position}
        onPosition={onPosition}
      />
      <Reading
        item={item}
        active={active}
        position={position}
        onPosition={onPosition}
      />
    </>
  );
}
const renderers: Partial<
  Record<Content["kind"], React.ComponentType<ResourceProps>>
> = {
  article: Reading,
  external_resource: Reading,
  video: Video,
  exercise: Exercise,
  quiz: Exercise,
};
function ResourceBody(props: ResourceProps) {
  const Renderer = renderers[props.item.kind] ?? Reading;
  return <Renderer {...props} />;
}

function NativeVideo({
  item,
  initialPosition,
  onPosition,
}: {
  item: Content;
  initialPosition: number;
  onPosition: (s: number) => void;
}) {
  const [session] = useState(() => crypto.randomUUID());
  const sequence = useRef(0);
  const checkpoint = useRef(0);
  const [error, setError] = useState("");
  function save(video: HTMLVideoElement) {
    const seconds = Math.floor(video.currentTime);
    checkpoint.current = Date.now();
    onPosition(seconds);
    void libraryApi
      .position(item.id, seconds, session, ++sequence.current, 0)
      .catch((e) => setError(errorMessage(e)));
  }
  return (
    <>
      <video
        controls
        preload="metadata"
        className="max-h-full w-full"
        src={item.metadata.url}
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = initialPosition;
        }}
        onTimeUpdate={(e) => {
          if (Date.now() - checkpoint.current > 10000) save(e.currentTarget);
        }}
        onPause={(e) => save(e.currentTarget)}
      />
      {error && <p role="alert">{error}</p>}
    </>
  );
}
