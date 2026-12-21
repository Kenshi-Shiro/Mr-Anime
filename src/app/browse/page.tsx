import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrowseFilters } from "@/components/browse-filters";
import { AnimeCard, AnimeCardSkeleton } from "@/components/anime-card";
import { browseCatalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Browse Anime",
  description: "Search and filter thousands of anime by genre, year, season, format, and status.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function parseArray(value?: string | string[]) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

async function BrowseContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Number(sp.page || 1) || 1;
  const genres = parseArray(sp.genres);
  const filters = {
    page,
    perPage: 24,
    search: typeof sp.search === "string" ? sp.search : undefined,
    genres,
    year: sp.year ? Number(sp.year) : undefined,
    season: typeof sp.season === "string" ? sp.season : undefined,
    format: typeof sp.format === "string" ? sp.format : undefined,
    status: typeof sp.status === "string" ? sp.status : undefined,
    sort: typeof sp.sort === "string" ? sp.sort : "POPULARITY_DESC",
  };

  const { items, pageInfo } = await browseCatalog(filters).catch(() => ({
    items: [],
    pageInfo: { total: 0, currentPage: 1, lastPage: 1, hasNextPage: false, perPage: 24 },
  }));

  function pageUrl(p: number) {
    const next = new URLSearchParams();
    Object.entries(sp).forEach(([key, value]) => {
      if (Array.isArray(value)) value.forEach((v) => next.append(key, v));
      else if (value) next.set(key, value);
    });
    next.set("page", String(p));
    return `/browse?${next.toString()}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6 sm:pt-32">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Browse Anime</h1>
        <p className="mt-2 text-muted-foreground">
          {pageInfo.total ? `${pageInfo.total.toLocaleString()} titles found` : "Find your next favorite series."}
        </p>
      </div>

      <BrowseFilters />

      {items.length === 0 ? (
        <div className="card-surface mt-10 flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-2xl">🔍</div>
          <h2 className="text-xl font-bold">No anime found</h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Try adjusting your filters or searching with a different title.
          </p>
          <Link href="/browse" className="btn-gradient mt-6">Clear filters</Link>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {items.map((anime, i) => (
              <AnimeCard key={anime.anilistId} anime={anime} index={i % 12} />
            ))}
          </div>

          {pageInfo.lastPage > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: Math.min(pageInfo.lastPage, 7) }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={pageUrl(p)}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-medium",
                    p === page ? "border-primary bg-primary text-white" : "border-border bg-card/60 hover:bg-muted",
                  )}
                >
                  {p}
                </Link>
              ))}
              {pageInfo.hasNextPage && (
                <Link href={pageUrl(page + 1)} className="btn-ghost !py-2 text-sm">Next →</Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 pt-32"><div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <AnimeCardSkeleton key={i} />)}</div></div>}>
      <BrowseContent searchParams={searchParams} />
    </Suspense>
  );
}
