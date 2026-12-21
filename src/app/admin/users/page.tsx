import { UsersTable } from "@/components/admin-tables";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true, name: true, email: true, role: true, createdAt: true,
      _count: { select: { comments: true, watchlist: true } },
    },
  }).catch(() => []);
  return (
    <div>
      <h2 className="section-title">Users</h2>
      <p className="mb-5 text-sm text-muted-foreground">Manage roles. Only admins can import anime and add video sources.</p>
      <UsersTable users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
    </div>
  );
}
