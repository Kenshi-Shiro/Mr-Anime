"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Download, Loader2, CheckCircle2 } from "lucide-react";

type Result = {
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  format: string | null;
  seasonYear: number | null;
  episodesCount: number | null;
};

export function AdminImport() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [searching, setSearching] = useState(false);
  const [importing, setImporting] = useState<number | null>(null);
  const [imported, setImported] = useState<number[]>([]);
  const [error, setError] = useState("");

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || "Search failed");
      else setResults(data.results || []);
    } finally {
      setSearching(false);
    }
  }

  async function importAnime(anilistId: number) {
    setImporting(anilistId);
    setError("");
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anilistId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Import failed");
      } else {
        setImported((ids) => [...ids, anilistId]);
        router.refresh();
      }
    } finally {
      setImporting(null);
    }
  }

  return (
    <div className="card-surface p-5">
      <h3 className="text-lg font-bold">Import from AniList</h3>
      <p className="mt-1 text-sm text-muted-foreground">Search AniList and import metadata. Video sources are never imported.</p>
      <form onSubmit={search} className="mt-4 flex gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} className="input" placeholder="Search anime by title..." />
        <button type="submit" disabled={searching} className="btn-gradient shrink-0">
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Search
        </button>
      </form>
      {error && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      {results.length > 0 && (
        <div className="mt-5 space-y-2">
          {results.map((r) => (
            <div key={r.anilistId} className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/40 p-2">
              <div className="relative aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-md bg-muted">
                {r.coverImage && <Image src={r.coverImage} alt="" fill sizes="44px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold">{r.titleEnglish || r.titleRomaji}</p>
                <p className="text-xs text-muted-foreground">[{r.anilistId}] {r.format} {r.seasonYear ? `• ${r.seasonYear}` : ""}</p>
              </div>
              <button
                onClick={() => importAnime(r.anilistId)}
                disabled={importing === r.anilistId || imported.includes(r.anilistId)}
                className="btn-ghost !py-2 text-xs"
              >
                {imported.includes(r.anilistId) ? <><CheckCircle2 className="h-4 w-4 text-green-500" /> Imported</> : importing === r.anilistId ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Download className="h-4 w-4" /> Import</>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
