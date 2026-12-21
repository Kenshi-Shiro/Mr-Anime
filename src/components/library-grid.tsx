import Image from "next/image";
import Link from "next/link";
import { Star, Trash2 } from "lucide-react";
import { cn, getDisplayTitle } from "@/lib/utils";

export type LibraryAnime = {
  id: string;
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  averageScore: number | null;
  genres: string[];
  status?: string;
  percent?: number;
  episodeTitle?: string;
};

export function LibraryGrid({ items, emptyTitle, emptyText }: { items: LibraryAnime[]; emptyTitle: string; emptyText: string }) {
  if (!items.length) {
    return (
      <div className="card-surface flex flex-col items-center gap-3 py-20 text-center text-muted-foreground">
        <div className="text-4xl">📺</div>
        <h2 className="text-lg font-semibold text-foreground">{emptyTitle}</h2>
        <p className="max-w-sm text-sm">{emptyText}</p>
        <Link href="/browse" className="btn-gradient mt-3">Browse anime</Link>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((a) => (
        <div key={a.id} className="card-surface group overflow-hidden transition-transform hover:-translate-y-1">
          <Link href={`/anime/${a.anilistId}`} className="relative block aspect-[2/3]">
            {a.coverImage ? <Image src={a.coverImage} alt={getDisplayTitle(a)} fill sizes="200px" className="object-cover" /> : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            {a.averageScore != null && (
              <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-1 text-[10px] font-bold text-amber-300">
                <Star className="h-3 w-3 fill-current" />{(a.averageScore / 10).toFixed(1)}
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 p-2">
              <p className="line-clamp-2 text-xs font-semibold text-white">{getDisplayTitle(a)}</p>
              {a.status && <p className="mt-1 text-[10px] text-primary">{a.status.replace(/_/g, " ")}</p>}
              {a.episodeTitle && <p className="mt-1 line-clamp-1 text-[10px] text-white/70">{a.episodeTitle}</p>}
              {a.percent != null && (
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/20">
                  <div className={cn("h-full bg-brand-gradient")} style={{ width: `${a.percent}%` }} />
                </div>
              )}
            </div>
          </Link>
        </div>
      ))}
    </div>
  );
}

export function RemoveButton({ itemId }: { itemId: string }) {
  return <button aria-label="Remove" className="text-muted-foreground hover:text-red-400"><Trash2 className="h-4 w-4" /></button>;
}
