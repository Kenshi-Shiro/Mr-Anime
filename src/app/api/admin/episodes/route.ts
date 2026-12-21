import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { episodeSchema } from "@/lib/validation";
import { isAllowedEmbed, isAllowedMediaUrl } from "@/lib/embed";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const animeId = req.nextUrl.searchParams.get("animeId");
  const episodes = await prisma.episode.findMany({
    where: animeId ? { animeId } : {},
    orderBy: [{ anime: { titleRomaji: "asc" } }, { number: "asc" }],
    take: 300,
    include: { anime: { select: { id: true, titleRomaji: true, titleEnglish: true } }, servers: { orderBy: { sortOrder: "asc" } }, _count: { select: { servers: true } } },
  }).catch(() => []);
  return NextResponse.json({ episodes });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const animeId = typeof body.animeId === "string" ? body.animeId : "";
  if (!animeId) return NextResponse.json({ error: "Missing animeId" }, { status: 400 });
  const parsed = episodeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });

  const anime = await prisma.anime.findUnique({ where: { id: animeId }, select: { id: true } });
  if (!anime) return NextResponse.json({ error: "Anime not found" }, { status: 404 });

  const duplicate = await prisma.episode.findUnique({ where: { animeId_number: { animeId, number: parsed.data.number } } });
  if (duplicate) return NextResponse.json({ error: `Episode ${parsed.data.number} already exists` }, { status: 409 });

  for (const server of parsed.data.servers) {
    if (server.type === "EMBED" && !isAllowedEmbed(server.url)) {
      return NextResponse.json({ error: `Embed domain not allowed: ${server.url}` }, { status: 400 });
    }
    if (server.type !== "EMBED" && !isAllowedMediaUrl(server.url)) {
      return NextResponse.json({ error: `Invalid video URL: ${server.url}` }, { status: 400 });
    }
  }

  try {
    const episode = await prisma.episode.create({
      data: {
        animeId,
        number: parsed.data.number,
        title: parsed.data.title || null,
        description: parsed.data.description || null,
        thumbnail: parsed.data.thumbnail || null,
        duration: parsed.data.duration || null,
        published: parsed.data.published,
        servers: {
          create: parsed.data.servers.map((s, i) => ({
            name: s.name,
            type: s.type,
            url: s.url,
            quality: s.quality || null,
            isSub: s.isSub,
            isDub: s.isDub,
            subtitlesUrl: s.subtitlesUrl || null,
            sortOrder: s.sortOrder ?? i,
            isActive: s.isActive,
          })),
        },
      },
      include: { servers: true },
    });
    return NextResponse.json({ episode }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create episode" }, { status: 500 });
  }
}
