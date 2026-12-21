"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Bookmark, Heart, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function AnimeActions({ animeId }: { animeId: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    fetch(`/api/watchlist?animeId=${animeId}`)
      .then((r) => r.json())
      .then((d) => setSaved(!!d.inWatchlist))
      .catch(() => {});
    fetch(`/api/favorites?animeId=${animeId}`)
      .then((r) => r.json())
      .then((d) => setFavorite(!!d.isFavorite))
      .catch(() => {});
  }, [animeId, session?.user]);

  async function toggle(kind: "watchlist" | "favorites") {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setLoading(true);
    try {
      if (kind === "watchlist") {
        const res = await fetch("/api/watchlist", {
          method: saved ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ animeId }),
        });
        if (res.ok) setSaved(!saved);
      } else {
        const res = await fetch("/api/favorites", {
          method: favorite ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ animeId }),
        });
        if (res.ok) setFavorite(!favorite);
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => toggle("watchlist")}
        disabled={loading}
        className={cn("btn-ghost !py-2.5 text-sm", saved && "!border-primary !text-primary")}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        {saved ? "In Watchlist" : "Add to Watchlist"}
      </button>
      <button
        onClick={() => toggle("favorites")}
        disabled={loading}
        className={cn("btn-ghost !py-2.5 text-sm", favorite && "!border-pink-500 !text-pink-500")}
      >
        <Heart className={cn("h-4 w-4", favorite && "fill-current")} />
        {favorite ? "Favorited" : "Favorite"}
      </button>
    </div>
  );
}
