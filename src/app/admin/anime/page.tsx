import Link from "next/link";
import Image from "next/image";
import { AdminImport } from "@/components/admin-import";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminAnimePage() {
  const anime = await prisma.anime.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { _count: { select: { episodes: true } } },
  }).catch(() => []);

  return (
    <div>
      <h2 className="section-title">Anime Library</h2>
      <AdminImport />

      <div className="mt-8 overflow-hidden rounded-2xl border border-border/70">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Anime</th>
                <th className="px-4 py-3">AniList ID</th>
                <th className="px-4 py-3">Episodes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {anime.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No anime imported yet.</td></tr>
              ) : anime.map((a) => (
                <tr key={a.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative aspect-[2/3] w-9 shrink-0 overflow-hidden rounded bg-muted">
                        {a.coverImage && <Image src={a.coverImage} alt="" fill sizes="36px" className="object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium">{a.titleEnglish || a.titleRomaji}</p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">{a.titleRomaji}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{a.anilistId}</td>
                  <td className="px-4 py-3">{a._count.episodes}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs ${a.published ? "bg-green-500/15 text-green-500" : "bg-muted text-muted-foreground"}`}>
                      {a.published ? "Published" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/episodes?animeId=${a.id}`} className="text-xs font-semibold text-primary hover:underline">Manage episodes →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
