import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = ["", "/browse", "/schedule", "/login", "/register"].map((path) => ({
    url: absoluteUrl(path),
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: path ? 0.7 : 1,
  }));

  const anime = await prisma.anime.findMany({
    where: { published: true },
    select: { anilistId: true, updatedAt: true },
    take: 5000,
  }).catch(() => []);

  return [
    ...staticPages,
    ...anime.map((a) => ({
      url: absoluteUrl(`/anime/${a.anilistId}`),
      lastModified: a.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
