import type { Metadata } from "next";
import { Suspense } from "react";
import { ScheduleGrid, type ScheduleItem } from "@/components/schedule-grid";
import { getAniListSchedule } from "@/server/anilist";

export const metadata: Metadata = {
  title: "Airing Schedule",
  description: "See which anime episodes air this week with the Mr.Anime weekly calendar.",
};

export const dynamic = "force-dynamic";

async function ScheduleContent() {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  let items: ScheduleItem[] = [];
  try {
    const res = await getAniListSchedule(
      Math.floor(start.getTime() / 1000),
      Math.floor(end.getTime() / 1000),
      1,
      100,
    );
    items = res.Page.airingSchedules
      .filter((s) => s.media && !s.media.isAdult)
      .map((s) => ({
        id: s.id,
        airingAt: s.airingAt,
        episode: s.episode,
        media: {
          anilistId: s.media.id,
          titleRomaji: s.media.title.romaji,
          titleEnglish: s.media.title.english,
          coverImage: s.media.coverImage?.large || s.media.coverImage?.extraLarge || null,
          bannerImage: s.media.bannerImage,
          averageScore: s.media.averageScore,
          genres: s.media.genres,
        },
      }));
  } catch {
    items = [];
  }

  return items.length ? (
    <ScheduleGrid items={items} />
  ) : (
    <div className="card-surface mt-8 flex flex-col items-center gap-3 py-20 text-center text-muted-foreground">
      <p className="text-lg font-semibold">Schedule unavailable</p>
      <p className="text-sm">AniList could not be reached. Please try again later.</p>
    </div>
  );
}

export default function SchedulePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-28 sm:px-6 sm:pt-32">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Airing Schedule</h1>
        <p className="mt-2 text-muted-foreground">Never miss an episode. See what&apos;s airing this week.</p>
      </div>
      <Suspense fallback={<div className="skeleton h-96 rounded-2xl" />}>
        <ScheduleContent />
      </Suspense>
    </div>
  );
}
