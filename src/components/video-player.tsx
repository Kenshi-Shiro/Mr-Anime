"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import type { ServerType } from "@prisma/client";

export type PlayerServer = {
  id: string;
  name: string;
  type: ServerType;
  url: string;
  quality: string | null;
  isSub: boolean;
  isDub: boolean;
  subtitlesUrl: string | null;
  provider?: string | null;
};

export function VideoPlayer({
  server,
  title,
  poster,
  startAt = 0,
  onProgress,
  onEnded,
}: {
  server: PlayerServer;
  title: string;
  poster?: string | null;
  startAt?: number;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(server.type !== "EMBED");
  const [error, setError] = useState<string | null>(null);
  const [embedKey, setEmbedKey] = useState(0);
  const initializedRef = useRef(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    initializedRef.current = false;
  }, [server.id, server.url, server.type]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || server.type === "EMBED") return;
    let hls: import("hls.js").default | null = null;

    function onLoadedMetadata() {
      setLoading(false);
      if (!initializedRef.current) {
        initializedRef.current = true;
        if (startAt > 0 && video && startAt < video.duration - 5) video.currentTime = startAt;
      }
    }

    const onError = () => {
      setError("This video could not be loaded. Try another server or report a broken link.");
      setLoading(false);
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("error", onError);

    if (server.type === "HLS") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = server.url;
      } else {
        import("hls.js")
          .then(({ default: Hls }) => {
            if (Hls.isSupported() && videoRef.current) {
              hls = new Hls({ enableWorker: true, lowLatencyMode: false });
              hls.loadSource(server.url);
              hls.attachMedia(videoRef.current);
              hls.on(Hls.Events.MANIFEST_PARSED, () => setLoading(false));
              hls.on(Hls.Events.ERROR, (_event, data) => {
                if (data.fatal) {
                  setError("Failed to load HLS stream. Try another server.");
                  setLoading(false);
                }
              });
            } else {
              setError("HLS playback is not supported in this browser.");
              setLoading(false);
            }
          })
          .catch(() => {
            setError("Failed to initialize video player.");
            setLoading(false);
          });
      }
    } else {
      video.src = server.url;
      if (video.readyState >= 1) onLoadedMetadata();
    }

    return () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("error", onError);
      if (hls) hls.destroy();
      video.removeAttribute("src");
      video.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server.id, server.url, server.type]);

  let lastReport = 0;
  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video || !onProgress) return;
    const now = Date.now();
    if (now - lastReport < 10000 && Math.floor(video.currentTime) % 5 !== 0) return;
    lastReport = now;
    onProgress(video.currentTime, video.duration || 0);
  }

  if (server.type === "EMBED") {
    let embedUrl: URL | null = null;
    try {
      embedUrl = new URL(server.url);
    } catch {
      embedUrl = null;
    }
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border/70 bg-black shadow-2xl">
        {embedUrl ? (
          <iframe
            key={`${server.id}-${embedKey}`}
            src={embedUrl.toString()}
            title={title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError("This embed could not be loaded. Try another server.");
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-sm text-red-400">Invalid embed URL</div>
        )}

        {loading && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="flex items-center gap-3 rounded-full border border-white/10 bg-black/60 px-4 py-2 text-sm text-white backdrop-blur">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Loading server...
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-amber-400" />
            <p className="max-w-md text-sm text-red-200">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                setEmbedKey((k) => k + 1);
              }}
              className="btn-ghost !border-white/20 !bg-white/5 !text-white hover:!bg-white/10"
            >
              <RefreshCw className="h-4 w-4" /> Retry server
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border/70 bg-black shadow-2xl">
      <video
        ref={videoRef}
        className="h-full w-full"
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
        onCanPlay={() => setLoading(false)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onTimeUpdate={handleTimeUpdate}
        onPause={() => {
          const video = videoRef.current;
          if (video && onProgress) onProgress(video.currentTime, video.duration || 0);
        }}
        onEnded={() => {
          const video = videoRef.current;
          if (video && onProgress) onProgress(video.duration || 0, video.duration || 0);
          onEnded?.();
        }}
      >
        {server.type === "MP4" && <source src={server.url} type="video/mp4" />}
        {server.subtitlesUrl && <track kind="subtitles" src={server.subtitlesUrl} srcLang="en" label="English" default />}
        Your browser does not support video playback.
      </video>

      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
          <AlertTriangle className="h-8 w-8 text-amber-400" />
          <p className="max-w-md text-sm text-red-200">{error}</p>
          <p className="text-xs text-white/60">Switch servers using the controls below the player.</p>
        </div>
      )}
    </div>
  );
}
