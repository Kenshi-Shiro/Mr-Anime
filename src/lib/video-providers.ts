export type ProviderAudio = "sub" | "dub";

export type BuiltInProviderId = "vidrift" | "vidnest" | "megaplay";

export type BuiltInProvider = {
  id: BuiltInProviderId;
  name: string;
  label: string;
  supportsAudio: boolean;
  /**
   * Known/implemented audio values. These are intentionally conservative and
   * only include values supported by the URL format shown in project docs.
   */
  audioValues: ProviderAudio[];
  buildUrl: (args: { anilistId: number; episode: number; audio: ProviderAudio }) => string;
};

function assertPositiveInt(name: string, value: number) {
  if (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value)) {
    throw new Error(`${name} must be a positive integer`);
  }
}

export function buildVidriftUrl(anilistId: number, episode: number) {
  assertPositiveInt("AniList ID", anilistId);
  if (!Number.isFinite(episode) || episode <= 0) throw new Error("Episode must be a positive number");
  // Vidrift requires AniList ID in the /embed/anilist/{anilist_id}/{episode} path.
  return `https://embed.vidrift.net/embed/anilist/${anilistId}/${episode}`;
}

export function buildVidnestUrl(anilistId: number, episode: number, audio: ProviderAudio) {
  assertPositiveInt("AniList ID", anilistId);
  if (!Number.isFinite(episode) || episode <= 0) throw new Error("Episode must be a positive number");
  // VidNest URL format: https://vidnest.fun/anime/[ANILIST_ID]/[EPISODE]/[SUB_OR_DUB]
  // Supported values used here are the documented sub/dub path segments.
  const subOrDub: ProviderAudio = audio === "dub" ? "dub" : "sub";
  return `https://vidnest.fun/anime/${anilistId}/${episode}/${subOrDub}`;
}

export function buildMegaplayUrl(anilistId: number, episode: number, audio: ProviderAudio) {
  assertPositiveInt("AniList ID", anilistId);
  if (!Number.isFinite(episode) || episode <= 0) throw new Error("Episode must be a positive number");
  // MegaPlay URL format: https://megaplay.buzz/stream/ani/{anilist-id}/{ep-num}/{language}
  // Language is kept to conservative sub/dub values to avoid inventing undocumented params.
  const language: ProviderAudio = audio === "dub" ? "dub" : "sub";
  return `https://megaplay.buzz/stream/ani/${anilistId}/${episode}/${language}`;
}

export const BUILT_IN_PROVIDERS: BuiltInProvider[] = [
  {
    id: "vidrift",
    name: "Vidrift",
    label: "Server 1 (Vidrift)",
    supportsAudio: false,
    audioValues: ["sub"],
    buildUrl: ({ anilistId, episode }) => buildVidriftUrl(anilistId, episode),
  },
  {
    id: "vidnest",
    name: "VidNest",
    label: "Server 2 (VidNest)",
    supportsAudio: true,
    audioValues: ["sub", "dub"],
    buildUrl: ({ anilistId, episode, audio }) => buildVidnestUrl(anilistId, episode, audio),
  },
  {
    id: "megaplay",
    name: "MegaPlay",
    label: "Server 3 (MegaPlay)",
    supportsAudio: true,
    audioValues: ["sub", "dub"],
    buildUrl: ({ anilistId, episode, audio }) => buildMegaplayUrl(anilistId, episode, audio),
  },
];

export function getProviderById(id: string) {
  return BUILT_IN_PROVIDERS.find((p) => p.id === id) ?? null;
}

export function isProviderAudio(value: unknown): value is ProviderAudio {
  return value === "sub" || value === "dub";
}
