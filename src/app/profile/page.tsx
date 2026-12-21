import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getContinueWatching } from "@/lib/catalog";
import { LibraryGrid, type LibraryAnime } from "@/components/library-grid";

export const dynamic = "force-dynamic";

export default async function ProfileOverview() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;
  const [watchlistCount, favoritesCount, historyCount, continueWatching] = await Promise.all([
    prisma.watchlistItem.count({ where: { userId: session.user.id } }).catch(() => 0),
    prisma.favorite.count({ where: { userId: session.user.id } }).catch(() => 0),
    prisma.watchProgress.count({ where: { userId: session.user.id } }).catch(() => 0),
    getContinueWatching(session.user.id),
  ]);

  const stats = [
    { label: "Watchlist", value: watchlistCount, href: "/profile/watchlist" },
    { label: "Favorites", value: favoritesCount, href: "/profile/favorites" },
    { label: "Episodes watched", value: historyCount, href: "/profile/history" },
  ];

  const items: LibraryAnime[] = continueWatching.slice(0, 6).map((p) => ({
    id: p.episode.id,
    anilistId: p.anime.anilistId,
    titleRomaji: p.anime.titleRomaji,
    titleEnglish: p.anime.titleEnglish,
    coverImage: p.anime.coverImage,
    averageScore: p.anime.averageScore,
    genres: p.anime.genres,
    percent: p.percent,
    episodeTitle: `Episode ${p.episode.number}`,
  }));

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card-surface p-5 transition-transform hover:-translate-y-1">
            <p className="text-3xl font-extrabold text-primary">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </Link>
        ))}
      </div>
      <h2 className="section-title mt-10">Continue Watching</h2>
      <LibraryGrid items={items} emptyTitle="Nothing in progress" emptyText="Start watching an episode and it will appear here." />
    </div>
  );
}
