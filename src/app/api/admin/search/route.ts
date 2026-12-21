import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { searchAniListAnime } from "@/server/anilist";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (search.length < 2) return NextResponse.json({ results: [] });
  try {
    const data = await searchAniListAnime(search, 1, 20);
    const results = data.Page.media.map((m) => ({
      anilistId: m.id,
      titleRomaji: m.title.romaji,
      titleEnglish: m.title.english,
      coverImage: m.coverImage?.large || m.coverImage?.extraLarge || null,
      format: m.format,
      seasonYear: m.seasonYear,
      episodesCount: m.episodes,
    }));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "AniList search unavailable" }, { status: 502 });
  }
}
