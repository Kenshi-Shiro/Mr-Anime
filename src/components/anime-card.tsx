"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Star, Plus, Heart } from "lucide-react";
import { useState } from "react";
import { cn, getDisplayTitle } from "@/lib/utils";

export type CardAnime = {
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  bannerImage: string | null;
  description: string | null;
  genres: string[];
  averageScore: number | null;
  episodesCount: number | null;
  format: string | null;
  seasonYear: number | null;
  localId?: string;
  episodeCount?: number;
};

export function AnimeCard({ anime, index = 0 }: { anime: CardAnime; index?: number }) {
  const [hovered, setHovered] = useState(false);
  const title = getDisplayTitle(anime);
  const href = `/anime/${anime.anilistId}`;
  const hasEpisodes = (anime.episodeCount ?? 0) > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.035, 0.4) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative w-full"
    >
      <Link href={href} className="block">
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted shadow-card ring-1 ring-white/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-glow sm:rounded-2xl">
          {anime.coverImage ? (
            <Image
              src={anime.coverImage}
              alt={title}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-violet-900/40 to-fuchsia-900/20 text-xs text-muted-foreground">
              No cover
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-90" />

          {anime.averageScore != null && (
            <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
              <Star className="h-3 w-3 fill-current" />
              {(anime.averageScore / 10).toFixed(1)}
            </div>
          )}
          {anime.format && (
            <span className="absolute left-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white/90 backdrop-blur-md">
              {anime.format}
            </span>
          )}

          <div className="absolute inset-x-0 bottom-0 p-3">
            <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-white drop-shadow-lg">{title}</h3>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-white/70">
              {anime.seasonYear && <span>{anime.seasonYear}</span>}
              {anime.episodesCount != null && <span>• {anime.episodesCount} eps</span>}
              {hasEpisodes && <span className="rounded bg-primary/80 px-1.5 py-0.5 text-[9px] font-bold text-white">WATCH</span>}
            </div>
          </div>

          {/* Hover preview */}
          <div
            className={cn(
              "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/80 to-transparent p-3 transition-opacity duration-300",
              hovered ? "opacity-100" : "opacity-0",
            )}
          >
            <p className="line-clamp-3 text-[11px] leading-relaxed text-white/75">
              {anime.description?.replace(/<[^>]*>/g, "") || "No description available."}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {anime.genres.slice(0, 2).map((g) => (
                <span key={g} className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] text-white/80">
                  {g}
                </span>
              ))}
            </div>
            <span className="btn-gradient mt-3 !w-full !py-2 text-xs">
              <Play className="h-3.5 w-3.5 fill-current" />
              {hasEpisodes ? "Watch Now" : "View Details"}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function AnimeCardSkeleton() {
  return (
    <div className="skeleton aspect-[2/3] w-full rounded-xl sm:rounded-2xl" />
  );
}
