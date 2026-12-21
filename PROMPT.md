Build a full-stack anime streaming website called "Mr.Anime".

TECH STACK
- Next.js (App Router) + TypeScript
- Tailwind CSS + Framer Motion
- PostgreSQL + Prisma
- Auth.js with two roles: user and admin

ANIME DATA (AniList)
- Fetch all anime metadata from the AniList GraphQL API (https://graphql.anilist.co): title, cover, banner, description, genres, score, status, format, season, episode count, trailer, characters, relations, recommendations and next airing time.
- Call AniList from the server only, cache responses, and handle rate limits (HTTP 429, Retry-After) gracefully.
- Store the AniList ID as the key that links local data to AniList.

EPISODE SOURCES (managed only by admin)
- Do not scrape or auto-fetch video sources from anywhere.
- Admin searches AniList, imports an anime, then adds episodes manually.
- Each episode has: number, title, thumbnail, and one or more servers.
- Each server has: name, type (HLS .m3u8, MP4 or iframe embed), URL, quality, sub/dub, and optional subtitle file.
- Include bulk add, edit, delete, reorder, publish/draft and broken-link reports.

PAGES
- Home: hero slider, Trending, Popular This Season, Recently Updated, Top Rated, Continue Watching
- Browse/Search: filters for genre, year, season, format, status, plus sorting
- Anime details: banner, info, episode list, characters, related, recommendations
- Watch: video player, server and sub/dub switch, episode sidebar, next/previous, auto-next, resume position, comments
- Schedule: weekly airing calendar
- User: login, watchlist, favorites, history, profile
- Admin dashboard: stats, anime, episodes, users, comments, reports, featured slider control

UI DESIGN
- Premium, cinematic dark theme with a light mode option
- Deep navy-black background, violet to pink accent gradient, glassmorphism navbar
- Large banner hero, smooth card hover previews, skeleton loaders, subtle animations
- Mobile-first and fully responsive, with a bottom navigation bar on mobile
- Custom "Mr.Anime" text logo

QUALITY AND SECURITY
- Protect all admin routes and APIs on the server
- Validate inputs, allow embeds only from admin-approved domains, sandbox iframes
- SEO metadata, sitemap, lazy-loaded images, error and empty states

DELIVERY
Build in phases: (1) setup and database, (2) AniList integration, (3) public pages, (4) admin panel, (5) player and user features, (6) polish and deployment guide. Test each phase before starting the next. Include .env.example and a README.