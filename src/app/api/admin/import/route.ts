import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAniListAnimeById, mapAniListMediaToAnime } from "@/server/anilist";

const schema = z.object({ anilistId: z.number().int().positive() });

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid AniList ID" }, { status: 400 });

  try {
    const data = await getAniListAnimeById(parsed.data.anilistId);
    if (!data.Media) return NextResponse.json({ error: "Anime not found on AniList" }, { status: 404 });
    const mapped = mapAniListMediaToAnime(data.Media);
    const anime = await prisma.anime.upsert({
      where: { anilistId: mapped.anilistId },
      create: mapped,
      update: { ...mapped, published: true },
    });

    // Cache relations/recommendations as lightweight local entries if they don't exist.
    const suggested = [
      ...(data.Media.relations?.edges ?? []).map((e) => e.node),
      ...(data.Media.recommendations?.nodes ?? []).map((n) => n.mediaRecommendation).filter(Boolean),
    ] as NonNullable<typeof data.Media.relations.edges[number]["node"]>[];
    const unique = new Map<number, typeof suggested[number]>();
    suggested.forEach((m) => { if (m && !m.isAdult && !unique.has(m.id)) unique.set(m.id, m); });

    for (const media of Array.from(unique.values()).slice(0, 20)) {
      const mappedRelated = mapAniListMediaToAnime(media);
      const existing = await prisma.anime.findUnique({ where: { anilistId: media.id }, select: { id: true } });
      if (existing) continue;
      await prisma.anime.create({
        data: {
          ...mappedRelated,
          published: false,
          anilistUpdatedAt: new Date(),
        },
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, anime });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Import failed" }, { status: 500 });
  }
}
