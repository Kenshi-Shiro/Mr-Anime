"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Pencil, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type Server = {
  id?: string;
  name: string;
  type: "HLS" | "MP4" | "EMBED";
  url: string;
  quality: string;
  isSub: boolean;
  isDub: boolean;
  subtitlesUrl: string;
  sortOrder: number;
  isActive: boolean;
};

type Episode = {
  id: string;
  number: number;
  title: string | null;
  thumbnail: string | null;
  published: boolean;
  animeId: string;
  anime: { id: string; titleRomaji: string; titleEnglish: string | null };
  servers: Server[];
};

type AnimeOption = { id: string; anilistId: number; titleRomaji: string; titleEnglish: string | null };

const emptyServer = (): Server => ({
  name: "Server 1",
  type: "HLS",
  url: "",
  quality: "1080p",
  isSub: true,
  isDub: false,
  subtitlesUrl: "",
  sortOrder: 0,
  isActive: true,
});

export function EpisodeManager({
  animeOptions,
  selectedAnimeId,
}: {
  animeOptions: AnimeOption[];
  selectedAnimeId?: string;
}) {
  const router = useRouter();
  const [animeId, setAnimeId] = useState(selectedAnimeId || animeOptions[0]?.id || "");
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Episode | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/episodes${animeId ? `?animeId=${animeId}` : ""}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || "Could not load episodes");
      else setEpisodes(data.episodes || []);
    } finally {
      setLoading(false);
    }
  }, [animeId]);

  useEffect(() => { load(); }, [load]);

  async function patch(id: string, data: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/episodes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) await load();
      else setError((await res.json().catch(() => ({}))).error || "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this episode and all its servers?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/episodes/${id}`, { method: "DELETE" });
      if (res.ok) await load();
      else setError((await res.json().catch(() => ({}))).error || "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  async function reorder(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= episodes.length) return;
    const a = episodes[index];
    const b = episodes[target];
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/episodes/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: b.number }),
      });
      if (!res.ok) { setError((await res.json().catch(() => ({}))).error || "Reorder failed"); return; }
      const res2 = await fetch(`/api/admin/episodes/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: a.number }),
      });
      if (!res2.ok) setError((await res2.json().catch(() => ({}))).error || "Reorder failed");
      await load();
    } finally {
      setBusy(false);
    }
  }

  function openNew() {
    setEditing(null);
    setShowForm(true);
  }

  function openEdit(ep: Episode) {
    setEditing(ep);
    setShowForm(true);
  }

  return (
    <div>
      <div className="card-surface flex flex-wrap items-center gap-3 p-4">
        <select
          value={animeId}
          onChange={(e) => {
            setAnimeId(e.target.value);
            router.replace(`/admin/episodes?animeId=${e.target.value}`);
          }}
          className="input !w-auto min-w-56 flex-1"
        >
          <option value="">All anime</option>
          {animeOptions.map((a) => (
            <option key={a.id} value={a.id}>{a.titleEnglish || a.titleRomaji} [{a.anilistId}]</option>
          ))}
        </select>
        <button onClick={openNew} disabled={!animeId} className="btn-gradient !py-2.5 text-sm"><Plus className="h-4 w-4" /> Add episode</button>
        <button onClick={() => setShowBulk(true)} disabled={!animeId} className="btn-ghost !py-2.5 text-sm"><Layers className="h-4 w-4" /> Bulk add</button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      {loading ? (
        <div className="mt-6 space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
      ) : episodes.length === 0 ? (
        <div className="card-surface mt-6 py-20 text-center text-muted-foreground">
          <p className="text-lg font-semibold text-foreground">No episodes yet</p>
          <p className="mt-1 text-sm">Add episodes manually with your own video servers.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {episodes.map((ep, i) => (
            <div key={ep.id} className="card-surface flex flex-wrap items-center gap-3 p-3">
              <div className="flex flex-col gap-1">
                <button disabled={busy} onClick={() => reorder(i, -1)} className="text-muted-foreground hover:text-primary disabled:opacity-30" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button disabled={busy} onClick={() => reorder(i, 1)} className="text-muted-foreground hover:text-primary disabled:opacity-30" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
              </div>
              <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-sm font-bold text-muted-foreground">
                {ep.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ep.thumbnail} alt="" className="h-full w-full object-cover" />
                ) : ep.number}
              </div>
              <div className="min-w-32 flex-1">
                <p className="text-sm font-semibold">Episode {ep.number} <span className="font-normal text-muted-foreground">— {ep.title || "Untitled"}</span></p>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                  {ep.anime.titleEnglish || ep.anime.titleRomaji} • {ep.servers.length} server{ep.servers.length !== 1 ? "s" : ""}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {ep.servers.map((s) => (
                    <span key={s.id || s.name} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{s.name} ({s.type}){s.isDub ? " Dub" : ""}</span>
                  ))}
                </div>
              </div>
              <span className={cn("rounded-full px-2 py-1 text-xs", ep.published ? "bg-green-500/15 text-green-500" : "bg-muted text-muted-foreground")}>
                {ep.published ? "Published" : "Draft"}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => patch(ep.id, { published: !ep.published })} disabled={busy} className="btn-ghost !p-2" title={ep.published ? "Unpublish" : "Publish"}>
                  {ep.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button onClick={() => openEdit(ep)} className="btn-ghost !p-2" title="Edit"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => remove(ep.id)} disabled={busy} className="btn-ghost !p-2 hover:!text-red-400" title="Delete"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <EpisodeForm
          episode={editing}
          animeId={animeId}
          maxNumber={Math.max(0, ...episodes.map((e) => e.number))}
          onClose={() => setShowForm(false)}
          onSaved={async () => { setShowForm(false); await load(); router.refresh(); }}
        />
      )}
      {showBulk && (
        <BulkForm
          animeId={animeId}
          onClose={() => setShowBulk(false)}
          onSaved={async () => { setShowBulk(false); await load(); router.refresh(); }}
        />
      )}
    </div>
  );
}

function EpisodeForm({ episode, animeId, maxNumber, onClose, onSaved }: {
  episode: Episode | null;
  animeId: string;
  maxNumber: number;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [form, setForm] = useState({
    number: episode?.number ?? maxNumber + 1,
    title: episode?.title || "",
    thumbnail: episode?.thumbnail || "",
    description: "",
    published: episode?.published ?? true,
  });
  const [servers, setServers] = useState<Server[]>(episode?.servers.length ? episode.servers.map((s) => ({ ...s })) : [emptyServer()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateServer(index: number, patch: Partial<Server>) {
    setServers((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(episode ? `/api/admin/episodes/${episode.id}` : "/api/admin/episodes", {
        method: episode ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          animeId,
          servers: servers.map((s, i) => ({ ...s, sortOrder: i })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Could not save episode"); return; }
      await onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={episode ? `Edit Episode ${episode.number}` : "Add Episode"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Episode number</label>
            <input type="number" min={0.1} step={0.1} value={form.number} onChange={(e) => setForm({ ...form, number: Number(e.target.value) })} className="input" required />
          </div>
          <div>
            <label className="label">Title (optional)</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" />
          </div>
        </div>
        <div>
          <label className="label">Thumbnail URL (optional)</label>
          <input value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} className="input" placeholder="https://..." />
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="input resize-none" />
        </div>

        <div className="border-t border-border/60 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-bold">Video servers</h4>
            <button type="button" onClick={() => setServers((s) => [...s, { ...emptyServer(), name: `Server ${s.length + 1}` }])} className="btn-ghost !py-1.5 text-xs"><Plus className="h-3.5 w-3.5" /> Add server</button>
          </div>
          <div className="space-y-4">
            {servers.map((s, i) => (
              <div key={i} className="rounded-xl border border-border/70 bg-background/40 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Server {i + 1}</span>
                  {servers.length > 1 && (
                    <button type="button" onClick={() => setServers((list) => list.filter((_, idx) => idx !== i))} className="text-xs text-red-400 hover:underline">Remove</button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Name</label>
                    <input value={s.name} onChange={(e) => updateServer(i, { name: e.target.value })} className="input" required />
                  </div>
                  <div>
                    <label className="label">Type</label>
                    <select value={s.type} onChange={(e) => updateServer(i, { type: e.target.value as Server["type"] })} className="input">
                      <option value="HLS">HLS (.m3u8)</option>
                      <option value="MP4">MP4</option>
                      <option value="EMBED">iframe embed</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="label">URL {s.type === "EMBED" && <span className="normal-case text-muted-foreground">(approved domains only)</span>}</label>
                  <input value={s.url} onChange={(e) => updateServer(i, { url: e.target.value })} className="input" placeholder={s.type === "HLS" ? "https://.../master.m3u8" : s.type === "MP4" ? "https://.../video.mp4" : "https://www.youtube.com/embed/..."} required />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Quality</label>
                    <input value={s.quality} onChange={(e) => updateServer(i, { quality: e.target.value })} className="input" placeholder="1080p" />
                  </div>
                  <div>
                    <label className="label">Subtitle file URL (optional)</label>
                    <input value={s.subtitlesUrl} onChange={(e) => updateServer(i, { subtitlesUrl: e.target.value })} className="input" placeholder="https://.../subs.vtt" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={s.isSub} onChange={(e) => updateServer(i, { isSub: e.target.checked })} className="accent-violet-500" /> Sub</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={s.isDub} onChange={(e) => updateServer(i, { isDub: e.target.checked })} className="accent-violet-500" /> Dub</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={s.isActive} onChange={(e) => updateServer(i, { isActive: e.target.checked })} className="accent-violet-500" /> Active</label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="accent-violet-500" /> Publish immediately</label>
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn-gradient">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save episode"}</button>
        </div>
      </form>
    </Modal>
  );
}

function BulkForm({ animeId, onClose, onSaved }: { animeId: string; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState({ from: 1, to: 12, titlePrefix: "Episode", published: false, serverName: "", serverUrl: "", serverType: "HLS" as Server["type"] });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/episodes/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId,
          from: form.from,
          to: form.to,
          titlePrefix: form.titlePrefix,
          published: form.published,
          server: form.serverUrl
            ? { name: form.serverName || "Server 1", type: form.serverType, url: form.serverUrl, quality: "1080p", isSub: true, isDub: false, isActive: true, sortOrder: 0 }
            : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Bulk add failed"); return; }
      await onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Bulk add episodes" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">From episode</label><input type="number" min={1} value={form.from} onChange={(e) => setForm({ ...form, from: Number(e.target.value) })} className="input" required /></div>
          <div><label className="label">To episode</label><input type="number" min={1} value={form.to} onChange={(e) => setForm({ ...form, to: Number(e.target.value) })} className="input" required /></div>
        </div>
        <div><label className="label">Title prefix</label><input value={form.titlePrefix} onChange={(e) => setForm({ ...form, titlePrefix: e.target.value })} className="input" /></div>
        <div className="rounded-xl border border-border/70 bg-background/40 p-3">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">Optional shared server (use {"{episode}"} in URL for episode number)</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Server name</label><input value={form.serverName} onChange={(e) => setForm({ ...form, serverName: e.target.value })} className="input" /></div>
            <div><label className="label">Type</label><select value={form.serverType} onChange={(e) => setForm({ ...form, serverType: e.target.value as Server["type"] })} className="input"><option value="HLS">HLS</option><option value="MP4">MP4</option><option value="EMBED">Embed</option></select></div>
          </div>
          <div className="mt-3"><label className="label">URL template</label><input value={form.serverUrl} onChange={(e) => setForm({ ...form, serverUrl: e.target.value })} className="input" placeholder="https://.../episode-{episode}.m3u8" /></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="accent-violet-500" /> Publish episodes</label>
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn-gradient">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add episodes"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-border bg-[hsl(var(--background))] p-5 shadow-2xl sm:rounded-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="text-2xl leading-none text-muted-foreground hover:text-foreground">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
