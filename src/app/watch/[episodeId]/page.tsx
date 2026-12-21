import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { WatchClient } from "@/components/watch-client";
import type { PlayerServer } from "@/components/video-player";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ episodeId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { episodeId } = await params;
  const episode = await prisma.episode.findUnique({
    where: { id: episodeId },
    include: { anime: true },
  }).catch(() => null);
  if (!episode) return { title: "Watch" };
  return {
    title: `Episode ${episode.number} — ${episode.anime.titleEnglish || episode.anime.titleRomaji}`,
    description: `Watch episode ${episode.number} of ${episode.anime.titleRomaji} on Mr.Anime.`,
  };
}

export default async function WatchPage({ params }: Props) {
  const { episodeId } = await params;
  const [episode, session] = await Promise.all([
    prisma.episode.findUnique({
      where: { id: episodeId },
      include: {
        anime: true,
        servers: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      },
    }).catch(() => null),
    auth().catch(() => null),
  ]);

  if (!episode || !episode.published) notFound();

  const [allEpisodes, progress] = await Promise.all([
    prisma.episode.findMany({
      where: { animeId: episode.animeId, published: true },
      orderBy: { number: "asc" },
      include: { servers: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }).catch(() => []),
    session?.user
      ? prisma.watchProgress.findUnique({
          where: { userId_episodeId: { userId: session.user.id, episodeId } },
        }).catch(() => null)
      : null,
  ]);

  const episodes = allEpisodes.map((ep) => ({
    id: ep.id,
    number: ep.number,
    title: ep.title,
    thumbnail: ep.thumbnail,
    servers: ep.servers.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      url: s.url,
      quality: s.quality,
      isSub: s.isSub,
      isDub: s.isDub,
      subtitlesUrl: s.subtitlesUrl,
    })) as PlayerServer[],
  }));

  const currentIndex = Math.max(0, episodes.findIndex((e) => e.id === episodeId));

  return (
    <WatchClient
      animeId={episode.anime.id}
      animeTitle={episode.anime.titleEnglish || episode.anime.titleRomaji}
      animeSlugTitle={episode.anime.titleRomaji}
      episodes={episodes}
      currentIndex={currentIndex}
      poster={episode.anime.bannerImage || episode.anime.coverImage}
      initialProgress={progress?.progress ?? 0}
      initialDuration={progress?.duration ?? 0}
    />
  );
}
