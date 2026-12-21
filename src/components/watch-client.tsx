"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Server, Languages, Flag, ListVideo, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle } from "lucide-react";
import { VideoPlayer, type PlayerServer } from "@/components/video-player";
import { CommentsSection } from "@/components/comments-section";
import { cn } from "@/lib/utils";

type EpisodeInfo = {
  id: string;
  number: number;
  title: string | null;
  thumbnail: string | null;
  servers: PlayerServer[];
};

export function WatchClient({
  animeId,
  animeTitle,
  animeSlugTitle,
  episodes,
  currentIndex,
  poster,
  initialProgress,
  initialDuration,
}: {
  animeId: string;
  animeTitle: string;
  animeSlugTitle: string;
  episodes: EpisodeInfo[];
  currentIndex: number;
  poster: string | null;
  initialProgress: number;
  initialDuration: number;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const current = episodes[currentIndex];
  const [serverId, setServerId] = useState(current.servers[0]?.id || "");
  const [language, setLanguage] = useState<"all" | "sub" | "dub">("all");
  const [autoNext, setAutoNext] = useState(true);
  const [startAt, setStartAt] = useState(initialProgress);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    setServerId(current.servers[0]?.id || "");
    setStartAt(initialProgress);
    setReported(false);
  }, [current.id, current.servers, initialProgress]);

  const filteredServers = useMemo(() => {
    if (language === "all") return current.servers;
    return current.servers.filter((s) => (language === "dub" ? s.isDub : s.isSub));
  }, [current.servers, language]);

  const server = current.servers.find((s) => s.id === serverId && filteredServers.some((f) => f.id === s.id)) || filteredServers[0];

  const prev = episodes[currentIndex - 1];
  const next = episodes[currentIndex + 1];

  function saveProgress(position: number, duration: number) {
    if (!session?.user || duration <= 0) return;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ episodeId: current.id, position, duration }),
      keepalive: true,
    }).catch(() => {});
  }

  function goToNext() {
    if (!next) return;
    router.push(`/watch/${next.id}`);
  }

  async function report() {
    if (reporting || reported) return;
    setReporting(true);
    try {
      await fetch("/api/progress/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ episodeId: current.id, message: `Broken link on server: ${server?.name || "unknown"} (${server?.url || "n/a"})` }),
      });
      setReported(true);
    } finally {
      setReporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 sm:pt-28">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href={`/anime/${animeId}`} className="text-xs font-semibold text-primary hover:underline">
            ← {animeSlugTitle}
          </Link>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">
            Episode {current.number}{current.title ? ` — ${current.title}` : ""}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {prev ? (
            <Link href={`/watch/${prev.id}`} className="btn-ghost !py-2 text-xs"><ChevronLeft className="h-4 w-4" /> Prev</Link>
          ) : null}
          {next ? (
            <Link href={`/watch/${next.id}`} className="btn-ghost !py-2 text-xs">Next <ChevronRight className="h-4 w-4" /></Link>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          {server ? (
            <VideoPlayer
              key={server.id}
              server={server}
              title={`${animeTitle} Episode ${current.number}`}
              poster={current.thumbnail || poster}
              startAt={startAt}
              onProgress={saveProgress}
              onEnded={() => {
                if (autoNext && next) setTimeout(goToNext, 1500);
              }}
            />
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-xl bg-black/80 text-center">
              <AlertCircle className="h-10 w-10 text-muted-foreground" />
              <p className="mt-3 text-sm font-semibold">No servers available</p>
              <p className="mt-1 text-xs text-muted-foreground">An admin needs to add a video server for this episode.</p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Server className="h-4 w-4 text-primary" /> Servers
            </div>
            <div className="flex flex-wrap gap-2">
              {filteredServers.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setServerId(s.id)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                    s.id === server?.id ? "border-primary bg-primary/15 text-primary" : "border-border bg-card/60 text-muted-foreground hover:border-primary/50",
                  )}
                >
                  {s.name}
                  {s.quality && <span className="ml-1 opacity-60">{s.quality}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Languages className="h-4 w-4 text-muted-foreground" />
            {(["all", "sub", "dub"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLanguage(l)}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-semibold uppercase",
                  language === l ? "bg-primary text-white" : "bg-muted text-muted-foreground",
                )}
              >
                {l === "all" ? "All" : l}
              </button>
            ))}
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} className="accent-violet-500" />
              Auto-next
            </label>
            <button onClick={report} disabled={reported || reporting} className="btn-ghost !py-1.5 text-xs">
              {reported ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> : <Flag className="h-3.5 w-3.5" />}
              {reported ? "Reported" : reporting ? "Reporting..." : "Report broken link"}
            </button>
          </div>

          <CommentsSection animeId={animeId} episodeId={current.id} />
        </div>

        <aside className="card-surface h-fit max-h-[75vh] overflow-y-auto p-3">
          <div className="mb-3 flex items-center gap-2 px-1">
            <ListVideo className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold">Episodes</h2>
            <span className="ml-auto text-xs text-muted-foreground">{episodes.length}</span>
          </div>
          <div className="space-y-1">
            {episodes.map((ep, i) => (
              <Link
                key={ep.id}
                href={`/watch/${ep.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-lg p-2 text-sm transition-colors",
                  i === currentIndex ? "bg-primary/15 text-primary" : "hover:bg-muted",
                )}
              >
                <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                  {ep.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ep.thumbnail} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs font-bold text-muted-foreground">{ep.number}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-1 text-xs font-semibold">Episode {ep.number}</p>
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">{ep.title || "Untitled"}</p>
                </div>
                {i === currentIndex && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
