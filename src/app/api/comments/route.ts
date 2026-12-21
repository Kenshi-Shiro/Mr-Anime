import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveAnime } from "@/lib/resolve-anime";
import { commentSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const animeId = req.nextUrl.searchParams.get("animeId");
  const episodeId = req.nextUrl.searchParams.get("episodeId");
  if (!animeId && !episodeId) {
    return NextResponse.json({ comments: [] });
  }
  try {
    const comments = await prisma.comment.findMany({
      where: {
        isHidden: false,
        ...(episodeId ? { episodeId } : {}),
        ...(!episodeId && animeId ? { anime: { OR: [{ id: animeId }, ...(/^\d+$/.test(animeId) ? [{ anilistId: Number(animeId) }] : [])] } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { name: true, image: true } } },
    });
    return NextResponse.json({ comments });
  } catch {
    return NextResponse.json({ comments: [] });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = commentSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const anime = await resolveAnime(parsed.data.animeId);
    if (!anime) return NextResponse.json({ error: "Anime not found" }, { status: 404 });

    if (parsed.data.episodeId) {
      const episode = await prisma.episode.findFirst({
        where: { id: parsed.data.episodeId, animeId: anime.id },
      });
      if (!episode) return NextResponse.json({ error: "Episode not found" }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: {
        userId: session.user.id,
        animeId: anime.id,
        episodeId: parsed.data.episodeId || null,
        content: parsed.data.content.trim(),
      },
      include: { user: { select: { name: true, image: true } } },
    });
    return NextResponse.json({ comment }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not post comment" }, { status: 500 });
  }
}
