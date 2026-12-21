import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({ role: z.enum(["USER", "ADMIN"]) });

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  if (id === session.user.id) return NextResponse.json({ error: "Cannot change your own role" }, { status: 400 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  try {
    await prisma.user.update({ where: { id }, data: { role: parsed.data.role } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update user" }, { status: 500 });
  }
}
