import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LibraryGrid, type LibraryAnime } from "@/components/library-grid";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;
  const items = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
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
  }));

  return (
    <div>
      <h2 className="section-title">Favorites</h2>
      <LibraryGrid items={mapped} emptyTitle="No favorites yet" emptyText="Tap the heart on an anime to save it here." />
    </div>
  );
}
