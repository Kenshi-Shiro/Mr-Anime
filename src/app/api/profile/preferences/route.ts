import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  preferredAudio: z.enum(["sub", "dub"]).optional(),
  preferredProvider: z.enum(["vidrift", "vidnest", "megaplay"]).optional(),
  autoNext: z.boolean().optional(),
  themePreference: z.enum(["dark", "light", "system"]).optional(),
  name: z.string().min(1).max(60).optional(),
  bio: z.string().max(300).optional().nullable(),
});

export async function GET() {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      image: true,
      bio: true,
      preferredAudio: true,
      preferredProvider: true,
      autoNext: true,
      themePreference: true,
    },
  });
  return NextResponse.json({ user });
}

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try {
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(parsed.data.preferredAudio ? { preferredAudio: parsed.data.preferredAudio } : {}),
        ...(parsed.data.preferredProvider ? { preferredProvider: parsed.data.preferredProvider } : {}),
        ...(typeof parsed.data.autoNext === "boolean" ? { autoNext: parsed.data.autoNext } : {}),
        ...(parsed.data.themePreference ? { themePreference: parsed.data.themePreference } : {}),
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio || null } : {}),
      } as any,
      select: {
        name: true,
        bio: true,
        preferredAudio: true,
        preferredProvider: true,
        autoNext: true,
        themePreference: true,
      } as any,
    });
    return NextResponse.json({ ok: true, user });
  } catch {
    return NextResponse.json({ error: "Could not save preferences" }, { status: 500 });
  }
}
