import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof body.featured === "boolean") data.featured = body.featured;
  if (typeof body.featuredOrder === "number") data.featuredOrder = body.featuredOrder;
  if (typeof body.published === "boolean") data.published = body.published;
  try {
    const anime = await prisma.anime.update({ where: { id }, data });
    return NextResponse.json({ ok: true, anime });
  } catch {
    return NextResponse.json({ error: "Could not update anime" }, { status: 500 });
  }
}
