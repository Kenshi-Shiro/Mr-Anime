import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { episodeSchema } from "@/lib/validation";
import { isAllowedEmbed, isAllowedMediaUrl } from "@/lib/embed";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  const existing = await prisma.episode.findUnique({ where: { id }, include: { servers: true } });
  if (!existing) return NextResponse.json({ error: "Episode not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = episodeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });

  if (parsed.data.number !== existing.number) {
    const duplicate = await prisma.episode.findUnique({
      where: { animeId_number: { animeId: existing.animeId, number: parsed.data.number } },
    });
    if (duplicate) return NextResponse.json({ error: `Episode ${parsed.data.number} already exists` }, { status: 409 });
  }

  for (const server of parsed.data.servers) {
    if (server.type === "EMBED" && !isAllowedEmbed(server.url)) {
      return NextResponse.json({ error: `Embed domain not allowed: ${server.url}` }, { status: 400 });
    }
    if (server.type !== "EMBED" && !isAllowedMediaUrl(server.url)) {
      return NextResponse.json({ error: `Invalid video URL: ${server.url}` }, { status: 400 });
    }
  }

  try {
    await prisma.$transaction([
      prisma.episodeServer.deleteMany({ where: { episodeId: id } }),
      prisma.episode.update({
        where: { id },
        data: {
          number: parsed.data.number,
          title: parsed.data.title || null,
          description: parsed.data.description || null,
          thumbnail: parsed.data.thumbnail || null,
          duration: parsed.data.duration || null,
          published: parsed.data.published,
        },
      }),
      prisma.episodeServer.createMany({
        data: parsed.data.servers.map((s, i) => ({
          episodeId: id,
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
      }),
    ]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update episode" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof body.published === "boolean") data.published = body.published;
  if (typeof body.number === "number" && body.number > 0) data.number = body.number;
  if (typeof body.title === "string") data.title = body.title || null;
  try {
    const episode = await prisma.episode.update({ where: { id }, data });
    return NextResponse.json({ ok: true, episode });
  } catch {
    return NextResponse.json({ error: "Could not update episode" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  try {
    await prisma.episode.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not delete episode" }, { status: 500 });
  }
}
