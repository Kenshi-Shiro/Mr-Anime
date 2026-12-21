import { ReportsTable } from "@/components/admin-tables";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const reports = await prisma.episodeReport.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: {
      user: { select: { name: true } },
      episode: { include: { anime: { select: { titleRomaji: true, titleEnglish: true, id: true } } } },
    },
  }).catch(() => []);
  return (
    <div>
      <h2 className="section-title">Broken Link Reports</h2>
      <p className="mb-5 text-sm text-muted-foreground">Review reports submitted by viewers for episode video sources.</p>
      <ReportsTable reports={reports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />
    </div>
  );
}
