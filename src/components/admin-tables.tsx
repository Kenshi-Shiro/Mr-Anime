"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EyeOff, Eye, Trash2, CheckCircle2, XCircle, ShieldCheck, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function UsersTable({ users }: { users: Array<{ id: string; name: string | null; email: string | null; role: string; createdAt: string; _count: { comments: number; watchlist: number } }> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function changeRole(id: string, role: "USER" | "ADMIN") {
    setBusy(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) setError((await res.json().catch(() => ({}))).error || "Could not update role");
      else router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70">
      {error && <p className="bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Activity</th><th className="px-4 py-3 text-right">Role</th></tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {users.length === 0 ? <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No users yet.</td></tr> : users.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <p className="font-medium">{u.name || "Anonymous"}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{u._count.watchlist} in list • {u._count.comments} comments</td>
                <td className="px-4 py-3 text-right">
                  <button
                    disabled={busy === u.id}
                    onClick={() => changeRole(u.id, u.role === "ADMIN" ? "USER" : "ADMIN")}
                    className={cn("btn-ghost !py-1.5 text-xs", u.role === "ADMIN" && "!border-primary !text-primary")}
                  >
                    {u.role === "ADMIN" ? <ShieldCheck className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                    {u.role}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CommentsTable({ comments }: { comments: Array<{ id: string; content: string; createdAt: string; isHidden: boolean; user: { name: string | null }; anime: { titleRomaji: string; titleEnglish: string | null; id: string; anilistId: number } }> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function action(id: string, method: "PATCH" | "DELETE") {
    setBusy(id);
    try {
      await fetch(`/api/admin/comments/${id}`, { method });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {comments.length === 0 ? <div className="card-surface py-16 text-center text-muted-foreground">No comments yet.</div> : comments.map((c) => (
        <div key={c.id} className={cn("card-surface flex items-start gap-3 p-4", c.isHidden && "opacity-50")}>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold">{c.user.name || "Anonymous"}</span>
              <span className="text-muted-foreground">on</span>
              <Link href={`/anime/${c.anime.anilistId}`} className="text-primary hover:underline">{c.anime.titleEnglish || c.anime.titleRomaji}</Link>
              <span className="text-muted-foreground">• {new Date(c.createdAt).toLocaleDateString()}</span>
              {c.isHidden && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Hidden</span>}
            </p>
            <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{c.content}</p>
          </div>
          <div className="flex gap-1">
            <button disabled={busy === c.id} onClick={() => action(c.id, "PATCH")} className="btn-ghost !p-2" title={c.isHidden ? "Show" : "Hide"}>
              {c.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button disabled={busy === c.id} onClick={() => { if (confirm("Delete this comment?")) action(c.id, "DELETE"); }} className="btn-ghost !p-2 hover:!text-red-400" title="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReportsTable({ reports }: { reports: Array<{ id: string; message: string; status: string; createdAt: string; episode: { id: string; number: number; anime: { id: string; titleRomaji: string; titleEnglish: string | null } }; user: { name: string | null } | null }> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function setStatus(id: string, status: "RESOLVED" | "DISMISSED") {
    setBusy(id);
    try {
      await fetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {reports.length === 0 ? <div className="card-surface py-16 text-center text-muted-foreground">No reports. All links are looking good!</div> : reports.map((r) => (
        <div key={r.id} className="card-surface p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={cn("rounded-full px-2 py-1 font-semibold", r.status === "OPEN" ? "bg-red-500/15 text-red-400" : "bg-muted text-muted-foreground")}>{r.status}</span>
            <span className="font-semibold">{r.episode.anime.titleEnglish || r.episode.anime.titleRomaji}</span>
            <span className="text-muted-foreground">Episode {r.episode.number}</span>
            <span className="text-muted-foreground">• {new Date(r.createdAt).toLocaleDateString()}</span>
            {r.user && <span className="text-muted-foreground">by {r.user.name}</span>}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{r.message}</p>
          {r.status === "OPEN" && (
            <div className="mt-3 flex gap-2">
              <button disabled={busy === r.id} onClick={() => setStatus(r.id, "RESOLVED")} className="btn-ghost !py-1.5 text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Resolve</button>
              <button disabled={busy === r.id} onClick={() => setStatus(r.id, "DISMISSED")} className="btn-ghost !py-1.5 text-xs"><XCircle className="h-3.5 w-3.5" /> Dismiss</button>
              <Link href={`/admin/episodes?animeId=${r.episode.anime.id}`} className="btn-ghost !py-1.5 text-xs">Manage episode →</Link>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
