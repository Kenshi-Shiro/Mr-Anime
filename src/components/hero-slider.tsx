"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Play, Plus, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { cn, getDisplayTitle, stripHtml } from "@/lib/utils";
import type { CardAnime } from "@/components/anime-card";

export function HeroSlider({ items }: { items: CardAnime[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), 7000);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  if (!items.length) return null;
  const current = items[index];
  const title = getDisplayTitle(current);
  const href = `/anime/${current.anilistId}`;

  function go(delta: number) {
    setIndex((i) => (i + delta + items.length) % items.length);
  }

  return (
    <section
      className="relative h-[68vh] min-h-[520px] w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence mode="popLayout">
        <motion.div
          key={current.anilistId}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          {current.bannerImage || current.coverImage ? (
            <Image
              src={current.bannerImage || current.coverImage!}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-20 sm:px-6 sm:pb-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.anilistId}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-gradient px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Featured
              </span>
              {current.averageScore != null && (
                <span className="flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur">
                  <Star className="h-3.5 w-3.5 fill-current" /> {(current.averageScore / 10).toFixed(1)}
                </span>
              )}
              {current.seasonYear && (
                <span className="rounded-full bg-black/50 px-3 py-1 text-xs text-white/80 backdrop-blur">{current.seasonYear}</span>
              )}
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight drop-shadow-2xl sm:text-6xl lg:text-7xl">
              {title}
            </h1>
            <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {stripHtml(current.description) || "Discover this featured anime on Mr.Anime."}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {(current.genres ?? []).slice(0, 4).map((genre) => (
                <Link
                  key={genre}
                  href={`/browse?genres=${encodeURIComponent(genre)}`}
                  className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-white/80 backdrop-blur transition-colors hover:border-primary hover:text-white"
                >
                  {genre}
                </Link>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={href} className="btn-gradient">
                <Play className="h-4 w-4 fill-current" /> Watch Now
              </Link>
              <Link href={href} className="btn-ghost !border-white/20 !bg-white/10 !text-white hover:!bg-white/20">
                <Plus className="h-4 w-4" /> Details
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <div className="mt-8 flex items-center gap-3">
            <button onClick={() => go(-1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur hover:bg-black/60" aria-label="Previous slide">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {items.map((item, i) => (
                <button
                  key={item.anilistId}
                  onClick={() => setIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={cn("h-1.5 rounded-full transition-all", i === index ? "w-8 bg-brand-gradient" : "w-2 bg-white/40")}
                />
              ))}
            </div>
            <button onClick={() => go(1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur hover:bg-black/60" aria-label="Next slide">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
