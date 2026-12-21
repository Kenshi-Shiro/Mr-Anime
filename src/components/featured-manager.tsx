"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Check } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  featured: boolean;
  featuredOrder: number;
  published: boolean;
};

export function FeaturedManager({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function update(item: Item, data: Record<string, unknown>) {
    setBusy(item.id);
    try {
      await fetch(`/api/admin/anime/${item.id}/featured`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  if (!items.length) return <div className="card-surface py-16 text-center text-muted-foreground">Import anime first, then feature them here.</div>;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.id} className={cn("card-surface overflow-hidden", item.featured && "border-primary/50 shadow-glow")}>
          <div className="relative aspect-[2/3]">
            {item.coverImage && <Image src={item.coverImage} alt={item.titleRomaji} fill sizes="300px" className="object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            {item.featured && (
              <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-brand-gradient px-2 py-1 text-[10px] font-bold text-white"><Star className="h-3 w-3 fill-current" /> Featured</span>
            )}
            <div className="absolute inset-x-0 bottom-0 p-3">
              <p className="line-clamp-1 text-sm font-bold text-white">{item.titleEnglish || item.titleRomaji}</p>
              <p className="text-[10px] text-white/70">AniList #{item.anilistId}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3">
            <button
              disabled={busy === item.id}
              onClick={() => update(item, { featured: !item.featured })}
              className={cn("btn-ghost flex-1 !py-2 text-xs", item.featured && "!border-primary !text-primary")}
            >
              {item.featured ? <><Check className="h-3.5 w-3.5" /> Featured</> : "Feature on home"}
            </button>
            {item.featured && (
              <input
                type="number"
                min={0}
                max={99}
                defaultValue={item.featuredOrder}
                onBlur={(e) => update(item, { featuredOrder: Number(e.target.value) })}
                className="input !w-16 !px-2 !py-2 text-center text-xs"
                title="Slide order"
              />
            )}
            <button
              disabled={busy === item.id}
              onClick={() => update(item, { published: !item.published })}
              className="btn-ghost !px-2 !py-2 text-[10px]"
              title={item.published ? "Hide from site" : "Show on site"}
            >
              {item.published ? "Visible" : "Hidden"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
