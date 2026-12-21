import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await auth().catch(() => null);
  const parsed = reportSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try {
    const report = await prisma.episodeReport.create({
      data: {
        userId: session?.user?.id || null,
        episodeId: parsed.data.episodeId,
        message: parsed.data.message,
      },
    });
    return NextResponse.json({ ok: true, id: report.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not submit report" }, { status: 500 });
  }
}
