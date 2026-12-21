import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LibraryGrid, type LibraryAnime } from "@/components/library-grid";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;
  const items = await prisma.watchlistItem.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: { anime: true },
  }).catch(() => []);

  const mapped: LibraryAnime[] = items.map((i) => ({
    id: i.id,
    anilistId: i.anime.anilistId,
    titleRomaji: i.anime.titleRomaji,
    titleEnglish: i.anime.titleEnglish,
    coverImage: i.anime.coverImage,
    averageScore: i.anime.averageScore,
    genres: i.anime.genres,
    status: i.status,
  }));

  return (
    <div>
      <h2 className="section-title">My Watchlist</h2>
      <LibraryGrid items={mapped} emptyTitle="Your watchlist is empty" emptyText="Add anime from any details page to track what you want to watch." />
    </div>
  );
}
