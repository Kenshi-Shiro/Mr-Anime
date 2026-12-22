import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;
  const items = await prisma.watchProgress.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { anime: true, episode: true },
  }).catch(() => []);

  if (!items.length) {
    return (
      <div>
        <h2 className="section-title">Watch History</h2>
        <div className="card-surface flex flex-col items-center gap-3 py-20 text-center text-muted-foreground">
          <p className="text-4xl">🕘</p>
          <p className="text-lg font-semibold text-foreground">No history yet</p>
          <p className="text-sm">Episodes you watch will be tracked here automatically.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="section-title">Watch History</h2>
      <div className="space-y-2">
        {items.map((item) => {
          const percent = item.duration > 0 ? Math.min(100, Math.round((item.progress / item.duration) * 100)) : 0;
          return (
            <Link key={item.id} href={`/watch/${item.episodeId}`} className="card-surface flex items-center gap-4 p-3 transition-colors hover:border-primary/50">
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.episode.thumbnail || item.anime.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.episode.thumbnail || item.anime.coverImage || ""} alt="" className="h-full w-full object-cover" />
                ) : null}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-black/30">
                  <div className="h-full bg-brand-gradient" style={{ width: `${percent}%` }} />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold">{item.anime.titleEnglish || item.anime.titleRomaji}</p>
                <p className="text-xs text-muted-foreground">
                  Episode {item.episode.number} • {item.completed ? "Completed" : `${percent}% watched`} • {new Date(item.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <span className="hidden text-xs text-primary sm:block">Resume</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
