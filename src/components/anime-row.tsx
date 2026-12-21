"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimeCard, type CardAnime } from "@/components/anime-card";

export function AnimeRow({ title, items, href }: { title: string; items: CardAnime[]; href?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;

  function scroll(dir: number) {
    ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  }

  return (
    <section className="mt-10">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6">
        <h2 className="section-title">{title}</h2>
        <div className="flex items-center gap-2">
          {href && (
            <a href={href} className="hidden text-xs font-semibold text-primary hover:underline sm:block">
              View all
            </a>
          )}
          <div className="hidden gap-1 sm:flex">
            <button onClick={() => scroll(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/60 hover:bg-muted" aria-label="Scroll left">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => scroll(1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/60 hover:bg-muted" aria-label="Scroll right">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={ref}
        className="no-scrollbar mx-auto mt-3 flex max-w-7xl snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:gap-4 sm:px-6"
      >
        {items.map((anime, i) => (
          <div key={`${anime.anilistId}-${i}`} className="w-[42vw] shrink-0 snap-start sm:w-[200px] lg:w-[210px]">
            <AnimeCard anime={anime} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
