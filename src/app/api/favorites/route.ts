import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveAnime } from "@/lib/resolve-anime";
import { favoriteSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await auth().catch(() => null);
  const animeId = req.nextUrl.searchParams.get("animeId");
  if (!session?.user || !animeId) return NextResponse.json({ isFavorite: false });
  try {
    const anime = await resolveAnime(animeId);
    if (!anime) return NextResponse.json({ isFavorite: false });
    const fav = await prisma.favorite.findUnique({
      where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
    });
    return NextResponse.json({ isFavorite: !!fav });
  } catch {
    return NextResponse.json({ isFavorite: false });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = favoriteSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try {
    const anime = await resolveAnime(parsed.data.animeId);
    if (!anime) return NextResponse.json({ error: "Anime not found" }, { status: 404 });
    await prisma.favorite.upsert({
      where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
      create: { userId: session.user.id, animeId: anime.id },
      update: {},
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not favorite" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const animeId = req.nextUrl.searchParams.get("animeId");
  if (!animeId) return NextResponse.json({ error: "Missing animeId" }, { status: 400 });
  try {
    const anime = await resolveAnime(animeId);
    if (anime) await prisma.favorite.deleteMany({ where: { userId: session.user.id, animeId: anime.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not unfavorite" }, { status: 500 });
  }
}
