import { FeaturedManager } from "@/components/featured-manager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminFeaturedPage() {
  const anime = await prisma.anime.findMany({
    orderBy: [{ titleRomaji: "asc" }],
    take: 200,
    select: {
      id: true, anilistId: true, titleRomaji: true, titleEnglish: true, coverImage: true,
      featured: true, featuredOrder: true, published: true,
    },
  }).catch(() => []);
  return (
    <div>
      <h2 className="section-title">Featured Slider</h2>
      <p className="mb-5 text-sm text-muted-foreground">Choose which anime appear in the homepage hero slider and their order.</p>
      <FeaturedManager items={anime} />
    </div>
  );
}
