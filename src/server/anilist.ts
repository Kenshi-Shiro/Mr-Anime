import "server-only";

const ANILIST_API = process.env.ANILIST_API_URL || "https://graphql.anilist.co";

type CacheEntry<T> = { data: T; expiresAt: number };
const cache = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL_MS = 1000 * 60 * 10; // 10 minutes

function getCache<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCache<T>(key: string, data: T, ttlMs = DEFAULT_TTL_MS) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export class AniListError extends Error {
  status?: number;
  retryAfter?: number;
  constructor(message: string, status?: number, retryAfter?: number) {
    super(message);
    this.name = "AniListError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function anilistFetch<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: { ttlMs?: number; retries?: number; cacheKey?: string } = {},
): Promise<T> {
  const { ttlMs = DEFAULT_TTL_MS, retries = 2, cacheKey } = options;
  const key = cacheKey ?? `${query}:${JSON.stringify(variables)}`;
  const cached = getCache<T>(key);
  if (cached) return cached;

  let attempt = 0;
  let lastError: unknown;

  while (attempt <= retries) {
    try {
      const res = await fetch(ANILIST_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
        // server-only; Next can cache fetches but we manage our own cache explicitly
        cache: "no-store",
      });

      if (res.status === 429) {
        const retryAfterHeader = res.headers.get("retry-after");
        const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : 2;
        const waitMs = Math.max(1000, retryAfterSec * 1000);
        if (attempt < retries) {
          await sleep(waitMs);
          attempt++;
          continue;
        }
        throw new AniListError("AniList rate limit exceeded. Please try again shortly.", 429, retryAfterSec);
      }

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new AniListError(`AniList request failed (${res.status}) ${text.slice(0, 200)}`, res.status);
      }

      const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
      if (json.errors?.length) {
        throw new AniListError(json.errors.map((e) => e.message).join("; "));
      }
      if (!json.data) throw new AniListError("AniList returned no data.");
      setCache(key, json.data, ttlMs);
      return json.data;
    } catch (err) {
      lastError = err;
      // Retry on transient network errors
      const isNetwork = err instanceof TypeError;
      if (isNetwork && attempt < retries) {
        await sleep(500 * (attempt + 1));
        attempt++;
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new AniListError("Unknown AniList error");
}

// ---------- Queries & helpers ----------

export const MEDIA_CARD_FIELDS = `
  id
  idMal
  title { romaji english native }
  coverImage { extraLarge large color }
  bannerImage
  description(asHtml: false)
  genres
  averageScore
  popularity
  status
  format
  season
  seasonYear
  episodes
  duration
  isAdult
  trailer { id site thumbnail }
  nextAiringEpisode { airingAt timeUntilAiring episode }
`;

export type AniListMedia = {
  id: number;
  idMal: number | null;
  title: { romaji: string; english: string | null; native: string | null };
  coverImage: { extraLarge: string | null; large: string | null; color: string | null } | null;
  bannerImage: string | null;
  description: string | null;
  genres: string[];
  averageScore: number | null;
  popularity: number | null;
  status: "RELEASING" | "FINISHED" | "NOT_YET_RELEASED" | "CANCELLED" | "HIATUS" | null;
  format: "TV" | "TV_SHORT" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC" | null;
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL" | null;
  seasonYear: number | null;
  episodes: number | null;
  duration: number | null;
  isAdult: boolean;
  trailer: { id: string | null; site: string | null; thumbnail: string | null } | null;
  nextAiringEpisode: { airingAt: number; timeUntilAiring: number; episode: number } | null;
};

export type AniListMediaFull = AniListMedia & {
  synonyms: string[];
  tags: { name: string; rank: number; isMediaSpoiler: boolean }[];
  source: string | null;
  countryOfOrigin: string | null;
  studios: { nodes: { name: string; isAnimationStudio: boolean }[] };
  characters: {
    edges: {
      role: string;
      node: { id: number; name: { full: string }; image: { large: string | null } | null };
      voiceActors: { name: { full: string }; image: { large: string | null } | null }[];
    }[];
  };
  relations: {
    edges: {
      relationType: string;
      node: AniListMedia;
    }[];
  };
  recommendations: {
    nodes: {
      rating: number;
      mediaRecommendation: AniListMedia | null;
    }[];
  };
};

function normalizeFormat(format: AniListMedia["format"]) {
  if (!format) return null;
  if (format === "TV_SHORT") return "TV";
  // Relations can include manga/novels; only keep formats supported by the local schema.
  const allowed = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL", "MUSIC"];
  return allowed.includes(format) ? format : null;
}

export function mapAniListMediaToAnime(media: AniListMedia | AniListMediaFull) {
  const trailerUrl =
    media.trailer?.site === "youtube" && media.trailer.id
      ? `https://www.youtube.com/watch?v=${media.trailer.id}`
      : media.trailer?.site === "dailymotion" && media.trailer.id
        ? `https://www.dailymotion.com/video/${media.trailer.id}`
        : null;

  const full = media as AniListMediaFull;
  return {
    anilistId: media.id,
    malId: media.idMal ?? null,
    titleRomaji: media.title.romaji,
    titleEnglish: media.title.english ?? null,
    titleNative: media.title.native ?? null,
    synonyms: full.synonyms ?? [],
    description: media.description ?? null,
    coverImage: media.coverImage?.extraLarge || media.coverImage?.large || null,
    bannerImage: media.bannerImage ?? null,
    genres: media.genres ?? [],
    tags: (full.tags ?? []).filter((t) => !t.isMediaSpoiler && t.rank >= 60).slice(0, 20).map((t) => t.name),
    averageScore: media.averageScore ?? null,
    popularity: media.popularity ?? null,
    status: media.status ?? null,
    format: normalizeFormat(media.format) as "TV" | "MOVIE" | "OVA" | "ONA" | "SPECIAL" | "MUSIC" | null,
    season: media.season ?? null,
    seasonYear: media.seasonYear ?? null,
    episodesCount: media.episodes ?? null,
    duration: media.duration ?? null,
    countryOfOrigin: full.countryOfOrigin ?? null,
    trailerUrl,
    trailerSite: media.trailer?.site ?? null,
    isAdult: media.isAdult ?? false,
    source: full.source ?? null,
    studios: (full.studios?.nodes ?? []).filter((s) => s.isAnimationStudio).map((s) => s.name),
    nextAiringAt: media.nextAiringEpisode?.airingAt ? new Date(media.nextAiringEpisode.airingAt * 1000) : null,
    nextAiringEpisode: media.nextAiringEpisode?.episode ?? null,
    anilistUpdatedAt: new Date(),
  };
}

export async function searchAniListAnime(search: string, page = 1, perPage = 20) {
  const query = `
    query ($search: String, $page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage hasNextPage }
        media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;
  return anilistFetch<{ Page: { pageInfo: { total: number; currentPage: number; hasNextPage: boolean }; media: AniListMedia[] } }>(
    query,
    { search, page, perPage },
    { ttlMs: 1000 * 60 * 5 },
  );
}

export async function getAniListAnimeById(id: number) {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_CARD_FIELDS}
        synonyms
        source
        countryOfOrigin
        tags { name rank isMediaSpoiler }
        studios { nodes { name isAnimationStudio } }
        characters(sort: [ROLE, RELEVANCE], perPage: 16) {
          edges {
            role
            node { id name { full } image { large } }
            voiceActors(language: JAPANESE, sort: RELEVANCE) { name { full } image { large } }
          }
        }
        relations {
          edges {
            relationType
            node {
              ${MEDIA_CARD_FIELDS}
            }
          }
        }
        recommendations(sort: RATING_DESC, perPage: 12) {
          nodes {
            rating
            mediaRecommendation {
              ${MEDIA_CARD_FIELDS}
            }
          }
        }
      }
    }
  `;
  return anilistFetch<{ Media: AniListMediaFull }>(query, { id }, { ttlMs: 1000 * 60 * 15, cacheKey: `anilist:media:${id}` });
}

export async function getAniListTrending(page = 1, perPage = 12) {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
    }
  `;
  return anilistFetch<{ Page: { media: AniListMedia[] } }>(query, { page, perPage }, { ttlMs: 1000 * 60 * 10, cacheKey: `trending:${page}:${perPage}` });
}

export async function getAniListPopularSeason(page = 1, perPage = 12) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const season = month <= 3 ? "WINTER" : month <= 6 ? "SPRING" : month <= 9 ? "SUMMER" : "FALL";
  const year = now.getFullYear();
  const query = `
    query ($page: Int, $perPage: Int, $season: MediaSeason, $seasonYear: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;
  return anilistFetch<{ Page: { media: AniListMedia[] } }>(query, { page, perPage, season, seasonYear: year }, { ttlMs: 1000 * 60 * 30, cacheKey: `season:${season}:${year}:${page}` });
}

export async function getAniListTopRated(page = 1, perPage = 12) {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
    }
  `;
  return anilistFetch<{ Page: { media: AniListMedia[] } }>(query, { page, perPage }, { ttlMs: 1000 * 60 * 30, cacheKey: `top:${page}:${perPage}` });
}

export async function getAniListRecentAiring(page = 1, perPage = 12) {
  // Recently updated / airing
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, status: RELEASING, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_CARD_FIELDS} }
      }
    }
  `;
  return anilistFetch<{ Page: { media: AniListMedia[] } }>(query, { page, perPage }, { ttlMs: 1000 * 60 * 10, cacheKey: `recent:${page}:${perPage}` });
}

export type BrowseFilters = {
  page?: number;
  perPage?: number;
  search?: string;
  genres?: string[];
  year?: number;
  season?: string;
  format?: string;
  status?: string;
  sort?: string;
};

export async function browseAniList(filters: BrowseFilters) {
  const {
    page = 1,
    perPage = 20,
    search,
    genres,
    year,
    season,
    format,
    status,
    sort = "POPULARITY_DESC",
  } = filters;

  const query = `
    query (
      $page: Int,
      $perPage: Int,
      $search: String,
      $genre_in: [String],
      $seasonYear: Int,
      $season: MediaSeason,
      $format: MediaFormat,
      $status: MediaStatus,
      $sort: [MediaSort]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage perPage }
        media(
          type: ANIME,
          isAdult: false,
          search: $search,
          genre_in: $genre_in,
          seasonYear: $seasonYear,
          season: $season,
          format: $format,
          status: $status,
          sort: $sort
        ) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  const variables: Record<string, unknown> = {
    page,
    perPage,
    sort: [sort],
  };
  if (search) variables.search = search;
  if (genres && genres.length) variables.genre_in = genres;
  if (year) variables.seasonYear = year;
  if (season) variables.season = season;
  if (format) variables.format = format;
  if (status) variables.status = status;

  const key = `browse:${JSON.stringify(variables)}`;
  return anilistFetch<{
    Page: {
      pageInfo: { total: number; currentPage: number; lastPage: number; hasNextPage: boolean; perPage: number };
      media: AniListMedia[];
    };
  }>(query, variables, { ttlMs: 1000 * 60 * 5, cacheKey: key });
}

export async function getAniListSchedule(weekStartUnix: number, weekEndUnix: number, page = 1, perPage = 50) {
  const query = `
    query ($page: Int, $perPage: Int, $airingAtGreater: Int, $airingAtLesser: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage currentPage }
        airingSchedules(
          airingAt_greater: $airingAtGreater,
          airingAt_lesser: $airingAtLesser,
          sort: TIME
        ) {
          id
          airingAt
          episode
          media {
            ${MEDIA_CARD_FIELDS}
          }
        }
      }
    }
  `;
  return anilistFetch<{
    Page: {
      pageInfo: { hasNextPage: boolean; currentPage: number };
      airingSchedules: { id: number; airingAt: number; episode: number; media: AniListMedia }[];
    };
  }>(
    query,
    { page, perPage, airingAtGreater: weekStartUnix, airingAtLesser: weekEndUnix },
    { ttlMs: 1000 * 60 * 10, cacheKey: `schedule:${weekStartUnix}:${weekEndUnix}:${page}` },
  );
}
