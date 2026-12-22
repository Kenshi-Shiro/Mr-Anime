# Project Audit Report (Mr.Anime)

## Summary

Inspected the existing Mr.Anime Next.js + TypeScript + Prisma/PostgreSQL codebase and implemented the requested video-provider integration and UI improvements without migrating away from Prisma/PostgreSQL.

## What was inspected

- App/routes: home, anime detail, watch, profile, auth, admin, API routes
- Prisma schema and DB usage (`prisma/schema.prisma`, `src/lib/prisma.ts`)
- Watch flow (`/watch/[episodeId]`, player, progress/report APIs)
- Profile flow (layout/pages, watchlist/favorites/history, auth session)
- Embed/media validation and constants

## Implemented

### 1) AniList ID-based video provider integration
- Added centralized provider service: `src/lib/video-providers.ts`
- Built-in providers:
  - Vidrift: `https://embed.vidrift.net/embed/anilist/{anilist_id}/{episode}`
  - VidNest: `https://vidnest.fun/anime/[ANILIST_ID]/[EPISODE]/[SUB_OR_DUB]`
  - MegaPlay: `https://megaplay.buzz/stream/ani/{anilist-id}/{ep-num}/{language}`
- Watch page now uses `episode.anime.anilistId` (AniList ID from DB record) + selected episode number.
- Provider switching updates iframe URL; episode navigation regenerates URLs for selected episode.
- Sub/Dub supported for VidNest/MegaPlay (`sub`/`dub` only). Vidrift has no documented audio segment in required URL format (toggle disabled for Vidrift).
- Added provider domains to embed allowlist defaults.

### 2) Watch page UI/UX
- Reworked watch UI (`WatchClient`) with premium dark layout.
- Added 3 built-in server buttons + fallback to existing manual DB servers.
- Added loading overlay/state on server switch, error state, retry action.
- Added/kept prev/next, episode sidebar, active episode highlight, auto-next.
- Added current anime/episode/provider/AniList ID context.
- Kept comments, broken server reporting, anime info link, watchlist/favorites on anime page, continue-watching/history integration.
- No fake cross-origin iframe playback controls added.

### 3) Profile page UI/UX
- Improved profile layout/header and tabs.
- Added `/profile/settings` page for profile/preferences.
- Added preferences API (`/api/profile/preferences`) using existing auth + Prisma.
- Profile now supports avatar/name/email/bio display, edit name/bio, watchlist/favorites/history/continue watching/recently watched, sub/dub preference, default provider, auto-next, theme preference.
- All profile data is scoped to the authenticated user.

### 4) Prisma/PostgreSQL preservation
- Kept Prisma and PostgreSQL datasource.
- No Firebase added.
- No existing models/relations removed.
- No DB reset or data deletion.
- Existing routes/services reused.
- Additive schema change only (User preferences): `preferredAudio`, `preferredProvider`, `autoNext`, `themePreference` (defaults).

## AniList ID / episode mapping

- AniList ID source: `Anime.anilistId` (Prisma)
- Episode source: `Episode.number` (Prisma)
- Watch route (`/watch/[episodeId]`) resolves episode record, then uses its anime's AniList ID for provider URLs.
- Internal DB IDs are not used in provider URLs.

## Tests performed

### Verified
- TypeScript check: `npx tsc --noEmit` ✅ passed
- Provider URL generation (Node verification) ✅
  - Vidrift: `https://embed.vidrift.net/embed/anilist/16498/1`
  - VidNest sub: `https://vidnest.fun/anime/16498/1/sub`
  - VidNest dub: `https://vidnest.fun/anime/16498/2/dub`
  - MegaPlay sub: `https://megaplay.buzz/stream/ani/16498/1/sub`
  - MegaPlay dub: `https://megaplay.buzz/stream/ani/16498/3/dub`
- Code inspection verified watch page passes `anilistId` (not internal anime CUID) to provider builder.

### Not fully verified (environment limitations)
- Production build (`npm run build`) ❌ blocked by broken/missing node_modules package files in this environment (missing `bcryptjs` implementation files and `ts-interface-checker/dist/util.js`; `tailwind-merge` types missing). This was not caused by the feature code changes, but build could not be completed here.
- Live provider playback in browser ❌ not tested (no running app session/browser validation against external providers). Per instructions, provider playback is **not claimed as working** beyond URL generation.
- Prisma migration execution ❌ not run (no validated DB connection / Prisma CLI environment mismatch). Schema change is additive and migration should be run in a proper environment.

## Remaining limitations / follow-ups

- Run Prisma migration for new User preference fields in a proper DB environment.
- Reinstall/repair dependencies in a clean environment, then run `npm run build`.
- Manually test Vidrift/VidNest/MegaPlay playback in-browser for real titles/episodes (provider availability varies by region/title).
- Cross-origin embeds cannot expose real playback position; progress for built-in embeds is a minimal "opened" record (native HLS/MP4 still tracks actual time).
- Vidrift audio toggle not available because required URL format has no documented sub/dub segment.

## Files added/updated (main)

- Added: `src/lib/video-providers.ts`
- Added: `src/app/api/profile/preferences/route.ts`
- Added: `src/app/profile/settings/page.tsx`
- Added: `src/components/profile-settings.tsx`
- Updated: `src/app/watch/[episodeId]/page.tsx`
- Updated: `src/components/watch-client.tsx`
- Updated: `src/components/video-player.tsx`
- Updated: `src/lib/constants.ts`
- Updated: `src/app/profile/layout.tsx`
- Updated: `src/app/profile/page.tsx`
- Updated: `src/components/profile-tabs.tsx`
- Updated: `src/components/library-grid.tsx`
- Updated: `src/app/profile/history/page.tsx`
- Updated: `prisma/schema.prisma` (additive user preference fields)
- Added docs: `VIDEO_PROVIDERS.md`, `WATCH_PAGE_AUDIT.md`, `PROJECT_AUDIT_REPORT.md`
