# Watch Page Audit (Mr.Anime)

## Scope audited
- `src/app/watch/[episodeId]/page.tsx`
- `src/components/watch-client.tsx`
- `src/components/video-player.tsx`
- `src/lib/video-providers.ts`
- `src/lib/embed.ts` / `src/lib/constants.ts`
- `src/app/api/progress/route.ts`
- `src/app/api/progress/report/route.ts`

## Issues found (before fix)
- Watch page used only admin-saved `EpisodeServer` records; it did **not** generate provider URLs from AniList ID + episode number.
- No built-in Vidrift/VidNest/MegaPlay provider integration.
- No provider URL builder/service; embed allowlist did not include the three requested providers.
- Server selector depended entirely on DB servers; no sub/dub provider URL switching for the requested providers.
- Player/loading/error UX was minimal for embeds (no retry state, weak loading feedback).
- Continue Watching relied on player `timeupdate`; cross-origin embeds cannot report playback progress.
- No user preference persistence for provider/audio/auto-next.

## Fixes implemented

### 1) AniList ID-based provider integration
- Watch page now loads anime record and passes `anime.anilistId` to the client.
- Added centralized provider config: `src/lib/video-providers.ts`.
- Built-in providers generated dynamically per episode:
  - Vidrift: `https://embed.vidrift.net/embed/anilist/{anilist_id}/{episode}`
  - VidNest: `https://vidnest.fun/anime/[ANILIST_ID]/[EPISODE]/[SUB_OR_DUB]`
  - MegaPlay: `https://megaplay.buzz/stream/ani/{anilist-id}/{ep-num}/{language}`
- Episode changes regenerate URLs because URL builders use the current `episode.number`.

### 2) Server/audio switching
- Added 3 built-in server buttons (Vidrift/VidNest/MegaPlay).
- Preserves existing manual DB servers as fallback options (when present).
- Sub/Dub toggle:
  - VidNest/MegaPlay: `sub`/`dub` URL segment supported.
  - Vidrift: audio toggle disabled (no documented sub/dub segment in required URL format).
- Selected provider/audio/auto-next are preserved in localStorage.
- When logged in, preferences are also saved via `/api/profile/preferences`.

### 3) Watch UI improvements
- Cleaner premium dark layout (player card, controls card, episode info card, sticky episode sidebar).
- Server switching shows loading indicator overlay/state.
- Error state shown for invalid/missing/unloadable embed or media source with retry/switch guidance.
- Prev/Next episode controls.
- Episode sidebar with active highlight and thumbnails.
- Auto-next toggle.
- Current anime/episode/provider/AniList ID context shown.
- "Report broken server" includes provider, AniList ID, episode, URL.

### 4) Progress / Continue Watching
- Existing `/api/progress` integration preserved for native HLS/MP4 playback.
- Added minimal "opened" progress write for logged-in users on watch page load (embed-safe fallback) so Continue Watching/History can still reflect watched episodes when using cross-origin providers.
- Existing history/continue-watching pages continue to read Prisma `WatchProgress`.

### 5) Safety / resilience
- URL generation is centralized and type-safe.
- Provider URL generation errors are caught per-provider (skips bad provider instead of crashing page).
- Embed URLs validated by URL constructor before rendering.
- Provider domains added to embed allowlist (`embed.vidrift.net`, `vidnest.fun`, `megaplay.buzz`).
- No fake cross-origin playback controls added (no fake play/pause/seek for iframe providers).

## Remaining limitations
- External provider availability cannot be guaranteed per title/episode/region.
- Cross-origin iframes do not expose real playback position; progress for embeds is approximate (opened/resume marker), not exact seconds.
- Vidrift has no documented audio-path variant in the required URL format.
- Live browser playback against the three external providers was **not** verified in this environment (no running app + external network/browser playback test). URL generation was verified with Node.
