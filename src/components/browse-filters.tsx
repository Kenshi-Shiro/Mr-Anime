"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { GENRES, ANIME_FORMATS, ANIME_STATUSES, SEASONS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const sorts = [
  { value: "POPULARITY_DESC", label: "Most Popular" },
  { value: "SCORE_DESC", label: "Top Rated" },
  { value: "TRENDING_DESC", label: "Trending" },
  { value: "START_DATE_DESC", label: "Newest" },
  { value: "FAVOURITES_DESC", label: "Most Favorited" },
];

export function BrowseFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [showFilters, setShowFilters] = useState(false);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 45 }, (_, i) => currentYear + 1 - i);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.push(`/browse?${next.toString()}`);
  }

  function toggleGenre(genre: string) {
    const selected = params.getAll("genres");
    const next = new URLSearchParams(params.toString());
    next.delete("genres");
    const updated = selected.includes(genre) ? selected.filter((g) => g !== genre) : [...selected, genre];
    updated.forEach((g) => next.append("genres", g));
    next.delete("page");
    router.push(`/browse?${next.toString()}`);
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    update("search", search.trim());
  }

  const activeGenres = params.getAll("genres");
  const hasFilters = activeGenres.length > 0 || ["year", "season", "format", "status"].some((k) => params.get(k));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <form onSubmit={submitSearch} className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search anime by title..."
            className="input !py-3 !pl-11"
          />
        </form>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={cn("btn-ghost !py-3", hasFilters && "!border-primary !text-primary")}
        >
          <SlidersHorizontal className="h-4 w-4" /> Filters
          {hasFilters && <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-white">{activeGenres.length + ["year", "season", "format", "status"].filter((k) => params.get(k)).length}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="card-surface space-y-5 p-5">
          <div>
            <span className="label">Genres</span>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  onClick={() => toggleGenre(genre)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    activeGenres.includes(genre)
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/50",
                  )}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="label">Year</span>
              <select value={params.get("year") || ""} onChange={(e) => update("year", e.target.value)} className="input">
                <option value="">Any year</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <span className="label">Season</span>
              <select value={params.get("season") || ""} onChange={(e) => update("season", e.target.value)} className="input">
                <option value="">Any season</option>
                {SEASONS.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div>
              <span className="label">Format</span>
              <select value={params.get("format") || ""} onChange={(e) => update("format", e.target.value)} className="input">
                <option value="">Any format</option>
                {ANIME_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <span className="label">Status</span>
              <select value={params.get("status") || ""} onChange={(e) => update("status", e.target.value)} className="input">
                <option value="">Any status</option>
                {ANIME_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}</option>)}
              </select>
            </div>
          </div>

          {hasFilters && (
            <button onClick={() => router.push("/browse")} className="btn-ghost !py-2 text-xs">
              <X className="h-3.5 w-3.5" /> Clear all filters
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-muted-foreground">Sort by</span>
        <select
          value={params.get("sort") || "POPULARITY_DESC"}
          onChange={(e) => update("sort", e.target.value)}
          className="input !w-auto !py-2 text-sm"
        >
          {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
    </div>
  );
}
