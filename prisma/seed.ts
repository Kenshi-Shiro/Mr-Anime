import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const sampleAnime = [
  {
    anilistId: 16498,
    titleRomaji: "Shingeki no Kyojin",
    titleEnglish: "Attack on Titan",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx16498-8d9n4.jpg",
    bannerImage: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-7G9Y6VQl.jpg",
    genres: ["Action", "Drama", "Fantasy"],
    averageScore: 87,
    status: "FINISHED" as const,
    format: "TV" as const,
    episodesCount: 25,
    published: true,
  },
  {
    anilistId: 1,
    titleRomaji: "Cowboy Bebop",
    titleEnglish: "Cowboy Bebop",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1-CWPAlTsJA5nf.jpg",
    genres: ["Action", "Sci-Fi", "Jazz"],
    averageScore: 88,
    status: "FINISHED" as const,
    format: "TV" as const,
    episodesCount: 26,
    published: true,
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@mranime.local";
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", passwordHash: await bcrypt.hash(adminPassword, 12) },
    create: {
      email: adminEmail,
      name: process.env.ADMIN_NAME || "Admin",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });
  console.log(`Admin ready: ${admin.email}`);

  for (const data of sampleAnime) {
    const anime = await prisma.anime.upsert({
      where: { anilistId: data.anilistId },
      update: {},
      create: data as Prisma.AnimeCreateInput,
    });
    console.log(`Anime ready: ${anime.titleEnglish || anime.titleRomaji}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
