import { CommentsTable } from "@/components/admin-tables";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminCommentsPage() {
  const comments = await prisma.comment.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true } }, anime: { select: { titleRomaji: true, titleEnglish: true, id: true, anilistId: true } } },
  }).catch(() => []);
  return (
    <div>
      <h2 className="section-title">Comments</h2>
      <p className="mb-5 text-sm text-muted-foreground">Hide inappropriate comments or remove spam.</p>
      <CommentsTable comments={comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() }))} />
    </div>
  );
}
