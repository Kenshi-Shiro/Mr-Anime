import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getContinueWatching } from "@/lib/catalog";
import { LibraryGrid, type LibraryAnime } from "@/components/library-grid";

export const dynamic = "force-dynamic";

export default async function ProfileOverview() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;

  const [watchlistCount, favoritesCount, historyCount, continueWatching, recent, favorites] = await Promise.all([
    prisma.watchlistItem.count({ where: { userId: session.user.id } }).catch(() => 0),
    prisma.favorite.count({ where: { userId: session.user.id } }).catch(() => 0),
    prisma.watchProgress.count({ where: { userId: session.user.id } }).catch(() => 0),
    getContinueWatching(session.user.id),
    prisma.watchProgress.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { anime: true, episode: true },
    }).catch(() => []),
    prisma.favorite.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { anime: true },
    }).catch(() => []),
  ]);

  const stats = [
    { label: "Watchlist", value: watchlistCount, href: "/profile/watchlist" },
    { label: "Favorites", value: favoritesCount, href: "/profile/favorites" },
    { label: "Episodes watched", value: historyCount, href: "/profile/history" },
  ];

  const continueItems: LibraryAnime[] = continueWatching.slice(0, 6).map((p) => ({
    id: p.episode.id,
    anilistId: p.anime.anilistId,
    titleRomaji: p.anime.titleRomaji,
    titleEnglish: p.anime.titleEnglish,
    coverImage: p.anime.coverImage,
    averageScore: p.anime.averageScore,
    genres: p.anime.genres,
    percent: p.percent,
    episodeTitle: `Episode ${p.episode.number}`,
    href: `/watch/${p.episode.id}`,
  }));

  const recentItems: LibraryAnime[] = recent.map((p) => ({
    id: p.id,
    anilistId: p.anime.anilistId,
    titleRomaji: p.anime.titleRomaji,
    titleEnglish: p.anime.titleEnglish,
    coverImage: p.anime.coverImage,
    averageScore: p.anime.averageScore,
    genres: p.anime.genres,
    percent: p.duration > 0 ? Math.min(100, Math.round((p.progress / p.duration) * 100)) : 0,
    episodeTitle: `Episode ${p.episode.number}${p.completed ? " • Completed" : ""}`,
    href: `/watch/${p.episode.id}`,
  }));

  const favoriteItems: LibraryAnime[] = favorites.map((f) => ({
    id: f.id,
    anilistId: f.anime.anilistId,
    titleRomaji: f.anime.titleRomaji,
    titleEnglish: f.anime.titleEnglish,
    coverImage: f.anime.coverImage,
    averageScore: f.anime.averageScore,
    genres: f.anime.genres,
  }));

  return (
    <div className="space-y-10">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card-surface p-5 transition-transform hover:-translate-y-1">
            <p className="text-3xl font-extrabold text-primary">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </Link>
        ))}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="section-title !mb-0">Continue Watching</h2>
          <Link href="/profile/history" className="text-sm text-primary hover:underline">View history</Link>
        </div>
        <LibraryGrid items={continueItems} emptyTitle="Nothing in progress" emptyText="Start watching an episode and it will appear here." />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="section-title !mb-0">Recently Watched</h2>
          <Link href="/profile/history" className="text-sm text-primary hover:underline">See all</Link>
        </div>
        <LibraryGrid items={recentItems} emptyTitle="No watch history" emptyText="Episodes you watch will show up here." />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="section-title !mb-0">Favorite Anime</h2>
          <Link href="/profile/favorites" className="text-sm text-primary hover:underline">See all</Link>
        </div>
        <LibraryGrid items={favoriteItems} emptyTitle="No favorites yet" emptyText="Tap the heart on an anime to save it here." />
      </section>
    </div>
  );
}
