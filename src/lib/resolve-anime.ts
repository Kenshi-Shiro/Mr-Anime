import "server-only";
import { prisma } from "@/lib/prisma";

/** Accepts either a local anime CUID or an AniList ID as a string. */
export async function resolveAnime(id: string) {
  if (/^\d+$/.test(id)) {
    return prisma.anime.findUnique({ where: { anilistId: Number(id) } });
  }
  return prisma.anime.findUnique({ where: { id } });
}
