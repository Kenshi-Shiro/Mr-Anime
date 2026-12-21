import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { progressSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const episodeId = req.nextUrl.searchParams.get("episodeId");
  if (!episodeId) return NextResponse.json({ error: "Missing episodeId" }, { status: 400 });
  try {
    const progress = await prisma.watchProgress.findUnique({
      where: { userId_episodeId: { userId: session.user.id, episodeId } },
    });
    return NextResponse.json({ progress });
  } catch {
    return NextResponse.json({ progress: null });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = progressSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const episode = await prisma.episode.findUnique({
      where: { id: parsed.data.episodeId },
      select: { id: true, animeId: true },
    });
    if (!episode) return NextResponse.json({ error: "Episode not found" }, { status: 404 });

    const { position, duration } = parsed.data;
    const completed = duration > 0 && position / duration >= 0.92;

    await prisma.watchProgress.upsert({
      where: { userId_episodeId: { userId: session.user.id, episodeId: episode.id } },
      create: {
        userId: session.user.id,
        animeId: episode.animeId,
        episodeId: episode.id,
        progress: position,
        duration,
        completed,
      },
      update: {
        progress: completed ? 0 : position,
        duration,
        completed,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save progress" }, { status: 500 });
  }
}
