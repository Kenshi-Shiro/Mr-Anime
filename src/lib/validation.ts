import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const commentSchema = z.object({
  animeId: z.string().min(1).max(100),
  episodeId: z.string().optional(),
  content: z.string().min(1).max(1000),
});

export const progressSchema = z.object({
  episodeId: z.string().min(1),
  position: z.number().min(0),
  duration: z.number().min(0),
});

export const reportSchema = z.object({
  episodeId: z.string().min(1),
  message: z.string().min(3).max(1000),
});

export const watchlistSchema = z.object({
  animeId: z.string().min(1),
  status: z.enum(["WATCHING", "COMPLETED", "ON_HOLD", "DROPPED", "PLAN_TO_WATCH"]).optional(),
});

export const favoriteSchema = z.object({
  animeId: z.string().min(1),
});

export const episodeServerSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(["HLS", "MP4", "EMBED"]),
  url: z.string().url().max(2000),
  quality: z.string().max(50).optional().nullable(),
  isSub: z.boolean().default(true),
  isDub: z.boolean().default(false),
  subtitlesUrl: z.union([z.string().url().max(2000), z.literal("")]).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const episodeSchema = z.object({
  number: z.number().positive().max(9999),
  title: z.string().max(200).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  thumbnail: z.union([z.string().url().max(2000), z.literal("")]).optional().nullable(),
  duration: z.number().int().min(0).max(100000).optional().nullable(),
  published: z.boolean().default(true),
  servers: z.array(episodeServerSchema).max(20).default([]),
});

export const bulkEpisodesSchema = z.object({
  animeId: z.string().min(1),
  from: z.number().int().min(1).max(5000),
  to: z.number().int().min(1).max(5000),
  titlePrefix: z.string().max(100).optional().default("Episode"),
  server: episodeServerSchema.optional(),
  published: z.boolean().default(false),
});
