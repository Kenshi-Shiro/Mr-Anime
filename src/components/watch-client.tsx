"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Info,
  Languages,
  ListVideo,
  Loader2,
  Play,
  RefreshCw,
  Server,
} from "lucide-react";
import { VideoPlayer, type PlayerServer } from "@/components/video-player";
import { CommentsSection } from "@/components/comments-section";
import { cn } from "@/lib/utils";
import { BUILT_IN_PROVIDERS, type ProviderAudio } from "@/lib/video-providers";

type EpisodeInfo = {
  id: string;
  number: number;
  title: string | null;
  thumbnail: string | null;
  servers: PlayerServer[];
};

const WATCH_PREFS_KEY = "mranime.watch.prefs";

type WatchPrefs = {
  provider?: string;
  audio?: ProviderAudio;
  autoNext?: boolean;
};

function readWatchPrefs(): WatchPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(WATCH_PREFS_KEY);
    return raw ? (JSON.parse(raw) as WatchPrefs) : {};
  } catch {
    return {};
  }
}

function saveWatchPrefs(prefs: WatchPrefs) {
  try {
    localStorage.setItem(WATCH_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function WatchClient({
  animeId,
  anilistId,
  animeTitle,
  animeSlugTitle,
  coverImage,
  episodes,
  currentIndex,
  poster,
  initialProgress,
  initialAudio,
  initialProvider,
  initialAutoNext,
}: {
  animeId: string;
  anilistId: number;
  animeTitle: string;
  animeSlugTitle: string;
  coverImage: string | null;
  episodes: EpisodeInfo[];
  currentIndex: number;
  poster: string | null;
  initialProgress: number;
  initialDuration: number;
  initialAudio: ProviderAudio;
  initialProvider: string;
  initialAutoNext: boolean;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const current = episodes[currentIndex];
  const [audio, setAudio] = useState<ProviderAudio>(initialAudio);
  const [selectedProviderId, setSelectedProviderId] = useState(initialProvider || "vidrift");
  const [autoNext, setAutoNext] = useState(initialAutoNext);
  const [startAt, setStartAt] = useState(initialProgress);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    const prefs = readWatchPrefs();
    if (prefs.audio === "sub" || prefs.audio === "dub") setAudio(prefs.audio);
    if (typeof prefs.provider === "string" && prefs.provider) setSelectedProviderId(prefs.provider);
    if (typeof prefs.autoNext === "boolean") setAutoNext(prefs.autoNext);
  }, []);

  useEffect(() => {
    setStartAt(initialProgress);
    setReported(false);
    setProviderError(null);
  }, [current.id, initialProgress]);

  useEffect(() => {
    saveWatchPrefs({ provider: selectedProviderId, audio, autoNext });
  }, [selectedProviderId, audio, autoNext]);

  const builtInServers = useMemo<PlayerServer[]>(() => {
    const servers: PlayerServer[] = [];
    for (const provider of BUILT_IN_PROVIDERS) {
      try {
        servers.push({
          id: `builtin-${provider.id}`,
          name: provider.label,
          type: "EMBED",
          url: provider.buildUrl({ anilistId, episode: current.number, audio }),
          quality: null,
          isSub: true,
          isDub: provider.supportsAudio,
          subtitlesUrl: null,
          provider: provider.id,
        });
      } catch {
        // Skip provider if URL generation fails for invalid inputs.
      }
    }
    return servers;
  }, [anilistId, current.number, audio]);

  const customServers = useMemo(() => {
    // Keep manual admin servers as fallbacks; they may be HLS/MP4/EMBED.
    return current.servers.filter((s) => s.url);
  }, [current.servers]);

  const allServers = useMemo(() => [...builtInServers, ...customServers], [builtInServers, customServers]);

  const activeServer = useMemo(() => {
    const found = allServers.find((s) => s.id === selectedProviderId || s.provider === selectedProviderId);
    if (found) return found;
    // Fallback: keep previous provider type if possible, else first available.
    return allServers[0] || null;
  }, [allServers, selectedProviderId]);

  useEffect(() => {
    if (!activeServer) return;
    if (activeServer.id !== selectedProviderId && activeServer.provider !== selectedProviderId) {
      setSelectedProviderId(activeServer.provider || activeServer.id);
    }
  }, [activeServer, selectedProviderId]);

  useEffect(() => {
    if (!activeServer) return;
    setSwitching(true);
    const t = setTimeout(() => setSwitching(false), 700);
    return () => clearTimeout(t);
  }, [activeServer?.id, activeServer?.url]);

  const prev = episodes[currentIndex - 1];
  const next = episodes[currentIndex + 1];
  const selectedProviderMeta = BUILT_IN_PROVIDERS.find((p) => p.id === (activeServer?.provider || selectedProviderId)) || null;
  const supportsAudio = selectedProviderMeta?.supportsAudio ?? false;

  function selectServer(server: PlayerServer) {
    setProviderError(null);
    const id = server.provider || server.id;
    setSelectedProviderId(id);
    const p = BUILT_IN_PROVIDERS.find((x) => x.id === id);
    if (p) savePreference({ preferredProvider: p.id });
  }

  function saveProgress(position: number, duration: number) {
    if (!session?.user || duration <= 0) return;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ episodeId: current.id, position, duration }),
      keepalive: true,
    }).catch(() => {});
  }

  // Cross-origin embeds cannot report playback time. Save a minimal progress record
  // so Continue Watching/History still work when using built-in providers.
  useEffect(() => {
    if (!session?.user) return;
    if (initialProgress > 0) return;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ episodeId: current.id, position: 1, duration: 100 }),
      keepalive: true,
    }).catch(() => {});
  }, [session?.user, current.id, initialProgress]);

  function goToEpisode(id: string) {
    router.push(`/watch/${id}`);
  }

  function goToNext() {
    if (!next) return;
    goToEpisode(next.id);
  }

  async function report() {
    if (reporting || reported || !activeServer) return;
    setReporting(true);
    try {
      await fetch("/api/progress/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episodeId: current.id,
          message: `Broken provider on watch page. Provider: ${activeServer.name} (${activeServer.provider || activeServer.type}). AniList: ${anilistId}. Episode: ${current.number}. URL: ${activeServer.url}`,
        }),
      });
      setReported(true);
    } finally {
      setReporting(false);
    }
  }

  async function savePreference(patch: { preferredProvider?: string; preferredAudio?: ProviderAudio; autoNext?: boolean }) {
    if (!session?.user) return;
    fetch("/api/profile/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24 sm:px-6 sm:pt-28">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/anime/${anilistId}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            ← {animeSlugTitle}
          </Link>
          <h1 className="mt-1 text-balance text-xl font-bold tracking-tight sm:text-2xl">
            Episode {current.number}
            {current.title ? <span className="text-muted-foreground"> — {current.title}</span> : null}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{animeTitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => prev && goToEpisode(prev.id)}
            disabled={!prev}
            className="btn-ghost !py-2 text-xs disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <button
            type="button"
            onClick={() => next && goToEpisode(next.id)}
            disabled={!next}
            className="btn-ghost !py-2 text-xs disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="relative">
            {activeServer ? (
              <VideoPlayer
                key={`${activeServer.id}-${activeServer.url}`}
                server={activeServer}
                title={`${animeTitle} Episode ${current.number}`}
                poster={current.thumbnail || poster}
                startAt={startAt}
                onProgress={saveProgress}
                onEnded={() => {
                  if (autoNext && next) setTimeout(goToNext, 1500);
                }}
              />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-border/70 bg-black/80 text-center">
                <AlertCircle className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 text-sm font-semibold">No servers available</p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  The built-in providers could not generate a valid URL for this episode. Try another episode or report the issue.
                </p>
              </div>
            )}
            {switching && activeServer && (
              <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Switching server...
              </div>
            )}
          </div>

          <div className="mt-4 card-surface p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Server className="h-4 w-4 text-primary" /> Servers
              </div>
              <div className="flex flex-wrap gap-2">
                {allServers.map((s) => {
                  const active = s.id === activeServer?.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => selectServer(s)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                        active
                          ? "border-primary bg-primary/15 text-primary shadow-[0_0_0_1px_rgba(139,92,246,.2)]"
                          : "border-border bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {s.name}
                      {s.quality ? <span className="ml-1 opacity-60">{s.quality}</span> : null}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!activeServer) return;
                  setProviderError(null);
                  setSelectedProviderId("");
                  setTimeout(() => setSelectedProviderId(activeServer.provider || activeServer.id), 0);
                }}
                className="ml-auto btn-ghost !py-2 text-xs"
                title="Reload selected server"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Reload
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/60 pt-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Languages className="h-4 w-4" />
                <span>Audio</span>
              </div>
              {(["sub", "dub"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    if (!supportsAudio && l === "dub") return;
                    setAudio(l);
                    savePreference({ preferredAudio: l });
                  }}
                  disabled={!supportsAudio && l === "dub"}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition-colors",
                    audio === l ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground",
                    !supportsAudio && l === "dub" && "cursor-not-allowed opacity-40",
                  )}
                  title={!supportsAudio && l === "dub" ? "This provider does not expose a separate dub URL" : undefined}
                >
                  {l}
                </button>
              ))}
              {!supportsAudio && (
                <span className="text-[11px] text-muted-foreground">Dub toggle unavailable for this server; use VidNest/MegaPlay.</span>
              )}

              <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={autoNext}
                  onChange={(e) => {
                    setAutoNext(e.target.checked);
                    savePreference({ autoNext: e.target.checked });
                  }}
                  className="accent-violet-500"
                />
                Auto-next
              </label>

              <button onClick={report} disabled={reported || reporting || !activeServer} className="btn-ghost !py-2 text-xs">
                {reported ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> : <Flag className="h-3.5 w-3.5" />}
                {reported ? "Reported" : reporting ? "Reporting..." : "Report broken server"}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span>Provider: <span className="text-foreground/80">{activeServer?.name || "None"}</span></span>
              <span>AniList ID: <span className="font-mono text-foreground/80">{anilistId}</span></span>
              <span>Episode: <span className="font-mono text-foreground/80">{current.number}</span></span>
              {activeServer?.url ? <span className="truncate max-w-full">Source configured</span> : null}
            </div>

            {providerError && (
              <p className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {providerError}
              </p>
            )}
          </div>

          <div className="mt-6 card-surface p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold">Episode Info</h2>
            </div>
            <div className="mt-4 flex gap-4">
              <div className="relative hidden aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:block">
                {coverImage ? <Image src={coverImage} alt={animeTitle} fill sizes="96px" className="object-cover" /> : null}
              </div>
              <div className="min-w-0">
                <p className="font-semibold">{animeTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Episode {current.number}{current.title ? `: ${current.title}` : ""}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  If a server fails to load, switch to another provider. Provider availability depends on the external source and may vary by title, episode, or region.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/anime/${anilistId}`} className="btn-ghost !py-2 text-xs">Anime details</Link>
                  {next && <button onClick={goToNext} className="btn-primary !py-2 text-xs"><Play className="h-3.5 w-3.5" /> Play next</button>}
                </div>
              </div>
            </div>
          </div>

          <CommentsSection animeId={animeId} episodeId={current.id} />
        </div>

        <aside className="card-surface h-fit overflow-hidden lg:sticky lg:top-24">
          <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
            <ListVideo className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold">Episodes</h2>
            <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{episodes.length}</span>
          </div>
          <div className="max-h-[70vh] overflow-y-auto p-2">
            <div className="space-y-1">
              {episodes.map((ep, i) => {
                const active = i === currentIndex;
                return (
                  <button
                    key={ep.id}
                    onClick={() => goToEpisode(ep.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors",
                      active ? "bg-primary/12 ring-1 ring-primary/30" : "hover:bg-muted/70",
                    )}
                  >
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {ep.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ep.thumbnail} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-xs font-bold text-muted-foreground">{ep.number}</span>
                      )}
                      {active && <span className="absolute inset-0 ring-2 ring-inset ring-primary/60" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={cn("line-clamp-1 text-xs font-semibold", active ? "text-primary" : "text-foreground")}>
                        Episode {ep.number}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-muted-foreground">{ep.title || "Untitled"}</p>
                    </div>
                    {active ? <span className="h-2 w-2 shrink-0 rounded-full bg-primary" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
