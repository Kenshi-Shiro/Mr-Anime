# Mr.Anime

A full-stack anime streaming website built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, PostgreSQL/Prisma, and Auth.js. Anime metadata comes from the AniList GraphQL API. **All video sources are added manually by admins — no scraping or auto-fetching of video links.**

## Features

- **Public**: cinematic hero slider, Trending / Popular This Season / Recently Updated / Top Rated rows, browse with AniList-powered filters and sorting, anime details (characters, relations, recommendations, next airing), weekly airing schedule, responsive dark/light theme with mobile bottom navigation.
- **Watch**: HLS (`.m3u8`), MP4, and allow-listed iframe embed servers, sub/dub switching, server switcher, episode sidebar, previous/next, auto-next, saved playback position, comments, and broken-link reports.
- **Users**: credentials + Google/Discord sign-in via Auth.js, watchlist, favorites, history, continue watching, profile.
- **Admin** (server-protected): stats dashboard, AniList search/import, manual episode and server CRUD, bulk add, reorder, publish/draft, users, comments, reports, homepage featured slider control.
- **Quality**: Zod input validation, server-side authorization checks, allow-listed HTTPS embed domains, sandboxed iframes, SEO metadata, sitemap/robots, skeletons, lazy images, error/empty states, AniList response caching with HTTP 429 + `Retry-After` backoff.

## Quick start

### 1. Install dependencies

```bash
npm install
npx prisma generate
```

### 2. Start PostgreSQL

A Docker Compose file is included:

```bash
docker compose up -d
```

Or use any PostgreSQL instance and set `DATABASE_URL` accordingly.

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

- Generate a secret: `openssl rand -base64 32` → `AUTH_SECRET`
- Set `DATABASE_URL`
- Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` before seeding
- Optionally add Google/Discord OAuth credentials
- Optionally extend `ALLOWED_EMBED_DOMAINS` with your approved embed hosts

### 4. Set up the database

```bash
npx prisma db push
npm run db:seed
```

The seed creates the admin account and two sample anime entries. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then use **Admin → Anime Library** to import real metadata from AniList.

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

```
src/
  app/                 App Router pages, route handlers, sitemap, error states
  components/          UI and client components (player, admin tools, cards, etc.)
  lib/                 Prisma client, Auth.js config, catalog helpers, validation, utils
  server/              Server-only AniList GraphQL client and queries
  types/               Module augmentation for Auth.js
prisma/schema.prisma   PostgreSQL data model
```

## Admin workflow

1. **Anime Library → Import from AniList**: search by title and import. This stores AniList metadata only.
2. **Episodes**: choose the imported anime, then add episodes manually. Each episode can have one or more servers:
   - **HLS**: `https://.../master.m3u8` (played with native HLS or hls.js)
   - **MP4**: direct `https://.../video.mp4`
   - **EMBED**: `https://` iframe URL whose hostname is in `ALLOWED_EMBED_DOMAINS`
   - Optional quality label, sub/dub flags, subtitle file URL, active toggle.
3. Use **Bulk add** for episode ranges. Use `{episode}` or `{ep}` inside a server URL template to substitute the episode number.
4. Publish episodes, reorder them, then feature the anime in the homepage slider.
5. Handle viewer comments and broken-link reports from the admin panel.

## Security notes

- All `/admin/*` pages and `/api/admin/*` handlers verify the session and `ADMIN` role on the server.
- Embeds must be HTTPS and match an approved domain; otherwise the API rejects them.
- Iframes use `sandbox`, `referrerPolicy`, and restricted `allow` permissions.
- Public mutation endpoints require authentication and validate every payload with Zod.
- Never expose a video source import/scraper endpoint — sources are admin-entered by design.

## Deployment guide

1. Use a managed PostgreSQL database (e.g. Neon, Supabase, Railway) and set `DATABASE_URL`.
2. Set `NEXT_PUBLIC_APP_URL` to the production origin (used for SEO metadata/sitemap).
3. Set a strong `AUTH_SECRET`, `AUTH_TRUST_HOST=true`, and OAuth callback URLs.
4. Run `npx prisma db push` (or `npx prisma migrate deploy` if using migrations) on release.
5. Run `npm run build` and start with `npm start` (or deploy to Vercel).
6. Seed the admin account once using `npm run db:seed` with production `ADMIN_*` env values, then change the password.
7. Add your CDN/video domains to the embed allow-list if needed and confirm HTTPS delivery.

## Build phases and verification

| Phase | Scope | Verification |
| --- | --- | --- |
| 1. Setup & database | Next.js app, Tailwind theme, Prisma schema, Auth.js, seed, Docker Postgres | `npx prisma generate`, `npx prisma db push`, `npm run db:seed` |
| 2. AniList integration | Server-only GraphQL client, caching, 429 retry/backoff, media mapping | Admin search/import and public listing queries |
| 3. Public pages | Home, Browse, Details, Schedule, SEO, states | `npm run build`, manual page review |
| 4. Admin panel | Protected dashboard, import, episode CRUD/bulk, moderation, featured control | Sign in as admin and exercise each admin route |
| 5. Player & user features | HLS/MP4/embed player, resume, auto-next, comments, watchlist/favorites/history | Add a test episode/server and play it |
| 6. Polish & deployment | Theme, animations, skeletons, mobile nav, sitemap/robots, README | `npx tsc --noEmit` and `npm run build` both pass |

> Anime metadata is © its respective owners and provided by [AniList](https://anilist.co). This project does not host or automatically retrieve video files; administrators are responsible for the sources they add.
