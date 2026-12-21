import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveAnime } from "@/lib/resolve-anime";
import { watchlistSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await auth().catch(() => null);
  const animeId = req.nextUrl.searchParams.get("animeId");
  if (!session?.user || !animeId) return NextResponse.json({ inWatchlist: false });
  try {
    const anime = await resolveAnime(animeId);
    if (!anime) return NextResponse.json({ inWatchlist: false });
    const item = await prisma.watchlistItem.findUnique({
      where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
    });
    return NextResponse.json({ inWatchlist: !!item, status: item?.status || null });
  } catch {
    return NextResponse.json({ inWatchlist: false });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = watchlistSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try {
    const anime = await resolveAnime(parsed.data.animeId);
    if (!anime) return NextResponse.json({ error: "Anime not found" }, { status: 404 });
    const item = await prisma.watchlistItem.upsert({
      where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
      create: { userId: session.user.id, animeId: anime.id, status: parsed.data.status || "PLAN_TO_WATCH" },
      update: { status: parsed.data.status || "PLAN_TO_WATCH" },
    });
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not add to watchlist" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const animeId = req.nextUrl.searchParams.get("animeId");
  if (!animeId) return NextResponse.json({ error: "Missing animeId" }, { status: 400 });
  try {
    const anime = await resolveAnime(animeId);
    if (anime) {
      await prisma.watchlistItem.deleteMany({ where: { userId: session.user.id, animeId: anime.id } });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not remove from watchlist" }, { status: 500 });
  }
}
