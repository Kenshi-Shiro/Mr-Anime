"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { cn, getDisplayTitle } from "@/lib/utils";

export type ScheduleItem = {
  id: number;
  airingAt: number;
  episode: number;
  media: {
    anilistId: number;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImage: string | null;
    bannerImage: string | null;
    averageScore: number | null;
    genres: string[];
  };
};

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ScheduleGrid({ items }: { items: ScheduleItem[] }) {
  const grouped: Record<number, ScheduleItem[]> = {};
  items.forEach((item) => {
    const day = new Date(item.airingAt * 1000).getDay();
    (grouped[day] ||= []).push(item);
  });

  const today = new Date().getDay();
  const activeDays = days.map((_, i) => i).filter((i) => (grouped[i]?.length ?? 0) > 0);
  const [selected, setSelected] = useState(activeDays.includes(today) ? today : (activeDays[0] ?? today));
  const dayItems = grouped[selected] || [];

  return (
    <div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-3">
        {days.map((day, i) => (
          <button
            key={day}
            onClick={() => setSelected(i)}
            disabled={(grouped[i]?.length ?? 0) === 0}
            className={cn(
              "flex min-w-28 shrink-0 flex-col items-center rounded-xl border px-4 py-3 transition-colors disabled:opacity-30",
              selected === i ? "border-primary bg-primary/15 text-primary" : "border-border bg-card/60 text-muted-foreground hover:border-primary/50",
            )}
          >
            <span className="text-xs font-semibold uppercase tracking-wide">{day.slice(0, 3)}</span>
            <span className="mt-1 text-lg font-bold">{grouped[i]?.length ?? 0}</span>
          </button>
        ))}
      </div>

      {dayItems.length === 0 ? (
        <div className="card-surface mt-6 flex flex-col items-center gap-3 py-20 text-center text-muted-foreground">
          <CalendarDays className="h-10 w-10" />
          <p>No anime scheduled for {days[selected]}.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {dayItems.map((item) => {
            const m = item.media;
            const title = getDisplayTitle(m);
            const time = new Date(item.airingAt * 1000);
            return (
              <Link key={item.id} href={`/anime/${m.anilistId}`} className="card-surface flex gap-4 overflow-hidden p-3 transition-all hover:-translate-y-0.5 hover:border-primary/50">
                <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg sm:w-24">
                  {m.coverImage ? <Image src={m.coverImage} alt={title} fill sizes="96px" className="object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <h3 className="line-clamp-1 text-sm font-bold sm:text-base">{title}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{m.titleRomaji}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-primary/15 px-2 py-1 font-semibold text-primary">EP {item.episode}</span>
                    <span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" /> {time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                    {m.averageScore != null && <span className="text-amber-400">★ {(m.averageScore / 10).toFixed(1)}</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.genres.slice(0, 3).map((g) => <span key={g} className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{g}</span>)}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
