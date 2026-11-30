import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/errors";
import { type Content, libraryApi } from "./library";

interface Player {
  getCurrentTime(): number;
  getPlayerState(): number;
  destroy(): void;
}
interface YouTube {
  Player: new (node: HTMLElement, options: object) => Player;
}
declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}
let loading: Promise<YouTube> | undefined;
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!loading)
    loading = new Promise<YouTube>((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        if (window.YT) resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        loading = undefined;
        script.remove();
        reject(new Error("Player indisponível"));
      };
      document.head.append(script);
    });
  return loading;
}
export function YoutubePlayer({
  item,
  onPosition,
  initialPosition,
}: {
  item: Content;
  initialPosition: number;
  onPosition: (seconds: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const start = useRef(initialPosition);
  const reportPosition = useEffectEvent(onPosition);
  const {
    id,
    metadata: { externalId },
  } = item;
  useEffect(() => {
    let disposed = false;
    let player: Player | undefined;
    let ready = false;
    let last = start.current;
    const session = crypto.randomUUID();
    let sequence = 0;
    let watched = 0;
    let playing = false;
    let previous = performance.now();
    const save = () => {
      if (!ready || !player) return;
      const now = performance.now();
      if (playing) watched += Math.min(now - previous, 6000) / 1000;
      playing = player.getPlayerState() === 1;
      previous = now;
      const seconds = Math.floor(player.getCurrentTime());
      if (!Number.isFinite(seconds) || seconds === last) return;
      last = seconds;
      reportPosition(seconds);
      void libraryApi
        .position(id, seconds, session, ++sequence, Math.floor(watched))
        .catch((error) => toast.error(errorMessage(error)));
    };
    void youtube()
      .then((api) => {
        if (disposed || !host.current) return;
        const node = document.createElement("div");
        host.current.replaceChildren(node);
        player = new api.Player(node, {
          videoId: externalId,
          width: "100%",
          height: "100%",
          playerVars: {
            start: start.current,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              ready = true;
            },
            onStateChange: save,
            onError: () => setFailed(true),
          },
        });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    const timer = window.setInterval(save, 5000);
    window.addEventListener("pagehide", save);
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener("pagehide", save);
      save();
      player?.destroy();
    };
  }, [id, externalId]);
  return (
    <div className="space-y-2">
      <div
        ref={host}
        className="aspect-video overflow-hidden rounded-lg bg-muted"
      />
      {failed && (
        <p role="status">O player não está disponível neste navegador.</p>
      )}
      <p className="text-sm text-muted-foreground">
        {item.metadata.source} ·{" "}
        <a
          className="underline"
          href={item.metadata.url}
          target="_blank"
          rel="noreferrer"
        >
          Assistir no YouTube
        </a>
      </p>
      <p className="text-xs text-muted-foreground">
        Todo o conteúdo da Khan Academy está disponível gratuitamente em{" "}
        <a className="underline" href="https://www.khanacademy.org">
          khanacademy.org
        </a>
        .
      </p>
    </div>
  );
}
