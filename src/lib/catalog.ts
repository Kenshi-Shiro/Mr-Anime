import "server-only";
import { prisma } from "@/lib/prisma";
import {
  mapAniListMediaToAnime,
  getAniListTrending,
  getAniListPopularSeason,
  getAniListTopRated,
  getAniListRecentAiring,
  browseAniList,
  getAniListAnimeById,
  type AniListMedia,
  type AniListMediaFull,
  type BrowseFilters,
} from "@/server/anilist";

export type MediaCardData = ReturnType<typeof mapAniListMediaToAnime> & {
  localId?: string;
  episodeCount?: number;
};

/**
 * Merge AniList listings with locally imported anime so we know which ones have episodes.
 */
async function withLocal(media: AniListMedia[]): Promise<MediaCardData[]> {
  if (!media.length) return [];
  const ids = media.map((m) => m.id);
  let local: Array<{ id: string; anilistId: number; _count: { episodes: number } }> = [];
  try {
    local = await prisma.anime.findMany({
      where: { anilistId: { in: ids } },
      select: { id: true, anilistId: true, _count: { select: { episodes: { where: { published: true } } } } },
    });
  } catch {
    // Database unavailable (e.g. during first setup) — AniList data still works.
  }
  const byAnilist = new Map(local.map((l) => [l.anilistId, l]));
  return media
    .filter((m) => !m.isAdult)
    .map((m) => ({
      ...mapAniListMediaToAnime(m),
      localId: byAnilist.get(m.id)?.id,
      episodeCount: byAnilist.get(m.id)?._count.episodes ?? 0,
    }));
}

export async function getHomeCatalog() {
  const [trending, season, recent, top, featuredAnime] = await Promise.allSettled([
    getAniListTrending(1, 12),
    getAniListPopularSeason(1, 12),
    getAniListRecentAiring(1, 12),
    getAniListTopRated(1, 12),
    prisma.anime.findMany({
      where: { featured: true, published: true },
      orderBy: [{ featuredOrder: "asc" }, { updatedAt: "desc" }],
      take: 5,
      select: { anilistId: true },
    }),
  ]);

  const empty = [] as MediaCardData[];
  const trendingData = trending.status === "fulfilled" ? await withLocal(trending.value.Page.media) : empty;
  const seasonData = season.status === "fulfilled" ? await withLocal(season.value.Page.media) : empty;
  const recentData = recent.status === "fulfilled" ? await withLocal(recent.value.Page.media) : empty;
  const topData = top.status === "fulfilled" ? await withLocal(top.value.Page.media) : empty;

  // Featured slides are admin-controlled; fall back to trending when none are set.
  let featuredData: MediaCardData[] = [];
  if (featuredAnime.status === "fulfilled" && featuredAnime.value.length) {
    const details = await Promise.allSettled(
      featuredAnime.value.map((f) => getAniListAnimeById(f.anilistId)),
    );
    const media = details
      .filter((d): d is PromiseFulfilledResult<Awaited<ReturnType<typeof getAniListAnimeById>>> => d.status === "fulfilled")
      .map((d) => d.value.Media)
      .filter(Boolean);
    featuredData = await withLocal(media);
  }

  return {
    hero: (featuredData.length ? featuredData : trendingData).slice(0, 5),
    trending: trendingData,
    season: seasonData,
    recent: recentData,
    top: topData,
  };
}

export async function browseCatalog(filters: BrowseFilters) {
  const result = await browseAniList(filters);
  const items = await withLocal(result.Page.media);
  return { items, pageInfo: result.Page.pageInfo };
}

export type AnimeDetailData = {
  anime: ReturnType<typeof mapAniListMediaToAnime> & { localId?: string };
  characters: Array<{
    name: string;
    role: string;
    image: string | null;
    voiceActor: string | null;
    voiceActorImage: string | null;
  }>;
  relations: MediaCardData[];
  recommendations: MediaCardData[];
  episodes: Array<{
    id: string;
    number: number;
    title: string | null;
    thumbnail: string | null;
    published: boolean;
    serverCount: number;
  }>;
};

export async function getAnimeDetail(id: number): Promise<AnimeDetailData | null> {
  const full = await getAniListAnimeById(id);
  const media = full.Media as AniListMediaFull;
  if (!media) return null;

  const local = await prisma.anime.findUnique({
    where: { anilistId: id },
    include: {
      episodes: {
        where: { published: true },
        orderBy: { number: "asc" },
        include: { _count: { select: { servers: { where: { isActive: true } } } } },
      },
    },
  }).catch(() => null);

  const relationMedia = (media.relations?.edges ?? []).map((e) => e.node);
  const recommendationMedia = (media.recommendations?.nodes ?? [])
    .filter((n) => n.mediaRecommendation)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 12)
    .map((n) => n.mediaRecommendation as AniListMedia);

  const [relations, recommendations] = await Promise.all([
    withLocal(relationMedia),
    withLocal(recommendationMedia),
  ]);

  return {
    anime: { ...mapAniListMediaToAnime(media), localId: local?.id },
    characters: (media.characters?.edges ?? []).map((edge) => ({
      name: edge.node.name.full,
      role: edge.role || "Supporting",
      image: edge.node.image?.large ?? null,
      voiceActor: edge.voiceActors?.[0]?.name.full ?? null,
      voiceActorImage: edge.voiceActors?.[0]?.image?.large ?? null,
    })),
    relations,
    recommendations,
    episodes: (local?.episodes ?? []).map((ep) => ({
      id: ep.id,
      number: ep.number,
      title: ep.title,
      thumbnail: ep.thumbnail,
      published: ep.published,
      serverCount: ep._count.servers,
    })),
  };
}

export async function getContinueWatching(userId?: string | null) {
  if (!userId) return [];
  try {
    const progress = await prisma.watchProgress.findMany({
      where: { userId, completed: false },
      orderBy: { updatedAt: "desc" },
      take: 10,
      include: { anime: true, episode: true },
    });
    return progress.map((p) => ({
      anime: p.anime,
      episode: p.episode,
      progress: p.progress,
      duration: p.duration,
      percent: p.duration > 0 ? Math.min(100, Math.round((p.progress / p.duration) * 100)) : 0,
    }));
  } catch {
    return [];
  }
}
