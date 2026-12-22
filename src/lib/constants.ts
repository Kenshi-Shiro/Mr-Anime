export const SITE_NAME = "Mr.Anime";
export const SITE_DESCRIPTION =
  "Mr.Anime is a premium anime streaming platform for discovering, tracking, and watching your favorite series.";

export const GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mahou Shoujo",
  "Mecha",
  "Music",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
  "Ecchi",
] as const;

export const ANIME_FORMATS = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL", "MUSIC"] as const;
export const ANIME_STATUSES = [
  "RELEASING",
  "FINISHED",
  "NOT_YET_RELEASED",
  "CANCELLED",
  "HIATUS",
] as const;
export const SEASONS = ["WINTER", "SPRING", "SUMMER", "FALL"] as const;

export const WATCH_STATUSES = [
  { value: "WATCHING", label: "Watching" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ON_HOLD", label: "On Hold" },
  { value: "DROPPED", label: "Dropped" },
  { value: "PLAN_TO_WATCH", label: "Plan to Watch" },
] as const;

const DEFAULT_ALLOWED_EMBED_DOMAINS = [
  "www.youtube.com",
  "youtube.com",
  "youtu.be",
  "player.vimeo.com",
  // Built-in watch providers (AniList ID based embeds)
  "embed.vidrift.net",
  "vidrift.net",
  "vidnest.fun",
  "megaplay.buzz",
];

export const ALLOWED_EMBED_DOMAINS = (process.env.ALLOWED_EMBED_DOMAINS ||
  DEFAULT_ALLOWED_EMBED_DOMAINS.join(","))
  .split(",")
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);
