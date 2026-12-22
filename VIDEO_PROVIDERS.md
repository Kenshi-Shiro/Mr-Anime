# Video Providers (Mr.Anime)

## AniList ID mapping (primary)

Mr.Anime uses **AniList** as the primary anime metadata source. The common identifier for playback is the anime's `anilistId` stored in the Prisma `Anime` record.

- Source of truth: `Anime.anilistId` (Prisma/PostgreSQL)
- Watch route receives an internal `episodeId` (`/watch/[episodeId]`)
- The watch page loads the episode + anime from Prisma, then reads `episode.anime.anilistId`
- Provider URLs are generated from:
  - `anilistId` (from DB record, **not** internal DB anime ID)
  - selected `episode.number`
  - selected audio mode (`sub`/`dub`) where supported

This keeps provider integration consistent even though internal DB IDs are CUIDs.

## Provider URL formats

### 1) Vidrift (built-in)
- Format: `https://embed.vidrift.net/embed/anilist/{anilist_id}/{episode}`
- Example: `https://embed.vidrift.net/embed/anilist/16498/1`
- Mapping:
  - `{anilist_id}` = AniList anime ID
  - `{episode}` = selected episode number
- Audio toggle: **not supported by URL format** (no sub/dub segment in documented format)
- Notes: Uses AniList ID in the `/embed/anilist/...` path as required.

### 2) VidNest (built-in)
- Format: `https://vidnest.fun/anime/[ANILIST_ID]/[EPISODE]/[SUB_OR_DUB]`
- Example shape: `https://vidnest.fun/anime/16498/1/sub`
- Mapping:
  - `[ANILIST_ID]` = AniList anime ID
  - `[EPISODE]` = selected episode number
  - `[SUB_OR_DUB]` = `sub` or `dub`
- Audio toggle: supported (`sub`/`dub`)

### 3) MegaPlay (built-in)
- Format: `https://megaplay.buzz/stream/ani/{anilist-id}/{ep-num}/{language}`
- Example shape: `https://megaplay.buzz/stream/ani/16498/1/sub`
- Mapping:
  - `{anilist-id}` = AniList anime ID
  - `{ep-num}` = selected episode number
  - `{language}` = `sub` or `dub` (conservative values used)
- Audio toggle: supported (`sub`/`dub`)

## Language/sub-dub parameter support (verified in code)

The implementation only uses **documented/conservative** values:

| Provider | Sub/Dub parameter | Supported values used | Notes |
|---|---|---|---|
| Vidrift | none in URL | n/a | No language segment in documented URL format |
| VidNest | path segment `[SUB_OR_DUB]` | `sub`, `dub` | Matches documented format |
| MegaPlay | path segment `{language}` | `sub`, `dub` | Conservative; no undocumented params added |

No undocumented query params or extra path params are invented.

## Implementation location

- Centralized provider config/service: `src/lib/video-providers.ts`
  - `buildVidriftUrl()`
  - `buildVidnestUrl()`
  - `buildMegaplayUrl()`
  - `BUILT_IN_PROVIDERS` registry (labels, audio support, URL builder)
- Watch page data wiring: `src/app/watch/[episodeId]/page.tsx`
  - Passes `anilistId` and episode list to client
- Watch UI/player switching: `src/components/watch-client.tsx`
  - Builds provider URLs from AniList ID + selected episode number
  - Switches iframe source on provider/episode/audio change
  - Preserves selected provider/audio/auto-next in localStorage and (when logged in) user preferences API
- Embed allowlist: `src/lib/constants.ts` / `src/lib/embed.ts`
  - Includes Vidrift/VidNest/MegaPlay domains for safe embed handling

## Fallback/manual servers

Admin-managed episode servers (`EpisodeServer` records) are still supported and shown after built-in providers. This preserves existing functionality for custom HLS/MP4/embed sources.

## Error/loading behavior

- Player shows loading state while switching/loading.
- Embed/player errors show a user-visible error state (no crash of whole watch page).
- User can retry/reload selected server and switch to another provider.
- Broken server can be reported via existing report API.

## Limitations

- External providers may be unavailable by title/region/episode; availability is not guaranteed.
- Cross-origin embeds cannot be controlled for true playback progress; Mr.Anime records a minimal "opened" progress entry for Continue Watching when logged in.
- Dub availability depends on the external provider's actual catalog; URL support does not guarantee dubbed content exists.
- Vidrift has no documented sub/dub URL switch in the required format, so audio toggle is disabled for Vidrift.
