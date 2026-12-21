import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bulkEpisodesSchema } from "@/lib/validation";
import { isAllowedEmbed, isAllowedMediaUrl } from "@/lib/embed";

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const parsed = bulkEpisodesSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });

  const { animeId, from, to, titlePrefix, server, published } = parsed.data;
  if (from > to || to - from > 500) return NextResponse.json({ error: "Invalid episode range (max 500)" }, { status: 400 });
  const anime = await prisma.anime.findUnique({ where: { id: animeId }, select: { id: true } });
  if (!anime) return NextResponse.json({ error: "Anime not found" }, { status: 404 });

  if (server) {
    if (server.type === "EMBED" && !isAllowedEmbed(server.url)) {
      return NextResponse.json({ error: `Embed domain not allowed: ${server.url}` }, { status: 400 });
    }
    if (server.type !== "EMBED" && !isAllowedMediaUrl(server.url)) {
      return NextResponse.json({ error: `Invalid video URL: ${server.url}` }, { status: 400 });
    }
  }

  try {
    let created = 0;
    for (let n = from; n <= to; n++) {
      const exists = await prisma.episode.findUnique({ where: { animeId_number: { animeId, number: n } }, select: { id: true } });
      if (exists) continue;
      await prisma.episode.create({
        data: {
          animeId,
          number: n,
          title: `${titlePrefix || "Episode"} ${n}`,
          published,
          servers: server
            ? {
                create: {
                  name: server.name,
                  type: server.type,
                  url: server.url.replace(/\{episode\}/g, String(n)).replace(/\{ep\}/g, String(n)),
                  quality: server.quality || null,
                  isSub: server.isSub,
                  isDub: server.isDub,
                  subtitlesUrl: server.subtitlesUrl || null,
                  sortOrder: server.sortOrder ?? 0,
                  isActive: server.isActive,
                },
              }
            : undefined,
        },
      });
      created++;
    }
    return NextResponse.json({ ok: true, created });
  } catch {
    return NextResponse.json({ error: "Bulk add failed" }, { status: 500 });
  }
}
