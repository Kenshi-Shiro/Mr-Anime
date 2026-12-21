import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { EpisodeManager } from "@/components/episode-manager";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ animeId?: string }> };

async function EpisodesContent({ searchParams }: Props) {
  const sp = await searchParams;
  const anime = await prisma.anime.findMany({
    orderBy: { titleRomaji: "asc" },
    select: { id: true, anilistId: true, titleRomaji: true, titleEnglish: true },
  }).catch(() => []);
  return <EpisodeManager animeOptions={anime} selectedAnimeId={sp.animeId} />;
}

export default function AdminEpisodesPage({ searchParams }: Props) {
  return (
    <div>
      <h2 className="section-title">Episode Management</h2>
      <p className="mb-5 text-sm text-muted-foreground">Add, edit, reorder, and publish episodes and their video servers.</p>
      <Suspense fallback={<div className="skeleton h-96 rounded-2xl" />}>
        <EpisodesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
