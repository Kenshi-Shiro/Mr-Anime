"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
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
  const initializedRef = useRef(false);

  useEffect(() => {
    setLoading(server.type !== "EMBED");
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

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("error", () => {
      setError("This video could not be loaded. Try another server or report a broken link.");
      setLoading(false);
    });

    if (server.type === "HLS") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = server.url;
      } else {
        import("hls.js").then(({ default: Hls }) => {
          if (Hls.isSupported() && videoRef.current) {
            hls = new Hls({ enableWorker: true, lowLatencyMode: false });
            hls.loadSource(server.url);
            hls.attachMedia(videoRef.current);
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
        }).catch(() => {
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
    let embedUrl: URL;
    try {
      embedUrl = new URL(server.url);
    } catch {
      return <div className="flex aspect-video items-center justify-center rounded-xl bg-black text-sm text-red-400">Invalid embed URL</div>;
    }
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={embedUrl.toString()}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
      <video
        ref={videoRef}
        className="h-full w-full"
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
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

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
          <p className="text-sm text-red-300">{error}</p>
          <p className="text-xs text-white/60">Switch servers using the controls below the player.</p>
        </div>
      )}
    </div>
  );
}
