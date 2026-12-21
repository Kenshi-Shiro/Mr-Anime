import Link from "next/link";
import { Database, ListVideo, Users, MessageSquare, Flag, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const [anime, episodes, users, comments, reports, featured] = await Promise.all([
    prisma.anime.count().catch(() => 0),
    prisma.episode.count().catch(() => 0),
    prisma.user.count().catch(() => 0),
    prisma.comment.count().catch(() => 0),
    prisma.episodeReport.count({ where: { status: "OPEN" } }).catch(() => 0),
    prisma.anime.count({ where: { featured: true } }).catch(() => 0),
  ]);

  const stats = [
    { label: "Anime imported", value: anime, icon: Database, href: "/admin/anime" },
    { label: "Episodes", value: episodes, icon: ListVideo, href: "/admin/episodes" },
    { label: "Users", value: users, icon: Users, href: "/admin/users" },
    { label: "Comments", value: comments, icon: MessageSquare, href: "/admin/comments" },
    { label: "Open reports", value: reports, icon: Flag, href: "/admin/reports" },
    { label: "Featured slides", value: featured, icon: Star, href: "/admin/featured" },
  ];

  return (
    <div>
      <h2 className="section-title">Overview</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="card-surface flex items-center gap-4 p-5 transition-transform hover:-translate-y-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="card-surface mt-8 p-6">
        <h3 className="text-lg font-bold">Quick start</h3>
        <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
          <li>1. Search AniList and import an anime from the Anime Library page.</li>
          <li>2. Add episodes manually with your own video servers (HLS, MP4, or approved embeds).</li>
          <li>3. Publish episodes and feature anime on the homepage slider.</li>
          <li>4. Moderate comments and broken-link reports as they come in.</li>
        </ol>
        <Link href="/admin/anime" className="btn-gradient mt-5">Import an anime</Link>
      </div>
    </div>
  );
}
