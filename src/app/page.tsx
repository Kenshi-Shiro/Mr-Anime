import { Suspense } from "react";
import Link from "next/link";
import { HeroSlider } from "@/components/hero-slider";
import { AnimeRow } from "@/components/anime-row";
import { AnimeCardSkeleton } from "@/components/anime-card";
import { getContinueWatching, getHomeCatalog } from "@/lib/catalog";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function RowSkeleton() {
  return (
    <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
      <div className="skeleton mb-4 h-7 w-48 rounded-lg" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="w-[42vw] shrink-0 sm:w-[200px]">
            <AnimeCardSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

async function HomeContent() {
  const session = await auth().catch(() => null);
  const [catalog, continueWatching] = await Promise.all([
    getHomeCatalog(),
    getContinueWatching(session?.user?.id),
  ]);

  return (
    <>
      <HeroSlider items={catalog.hero} />

      <div className="relative z-10 -mt-6">
        {continueWatching.length > 0 && (
          <section className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
            <h2 className="section-title">Continue Watching</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {continueWatching.map((item) => (
                <Link
                  key={item.episode.id}
                  href={`/watch/${item.episode.id}`}
                  className="card-surface flex gap-3 overflow-hidden p-2 transition-transform hover:-translate-y-0.5"
                >
                  <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg">
                    {item.episode.thumbnail || item.anime.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.episode.thumbnail || item.anime.coverImage!} alt="" className="h-full w-full object-cover" />
                    ) : null}
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                      <div className="h-full bg-brand-gradient" style={{ width: `${item.percent}%` }} />
                    </div>
                  </div>
                  <div className="min-w-0 py-1">
                    <p className="line-clamp-1 text-sm font-semibold">{item.anime.titleEnglish || item.anime.titleRomaji}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Episode {item.episode.number} • {item.percent}%</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <AnimeRow title="Trending Now" items={catalog.trending} href="/browse?sort=TRENDING_DESC" />
        <AnimeRow title="Popular This Season" items={catalog.season} href="/browse" />
        <AnimeRow title="Recently Updated" items={catalog.recent} href="/browse?status=RELEASING" />
        <AnimeRow title="Top Rated" items={catalog.top} href="/browse?sort=SCORE_DESC" />
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<><div className="skeleton h-[68vh] min-h-[520px] w-full" /><RowSkeleton /><RowSkeleton /></>}>
      <HomeContent />
    </Suspense>
  );
}
