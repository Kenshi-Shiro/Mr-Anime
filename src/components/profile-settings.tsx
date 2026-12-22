"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";

type Prefs = {
  name: string;
  bio: string;
  preferredAudio: "sub" | "dub";
  preferredProvider: "vidrift" | "vidnest" | "megaplay";
  autoNext: boolean;
  themePreference: "dark" | "light" | "system";
};

export function ProfileSettings() {
  const [prefs, setPrefs] = useState<Prefs>({
    name: "",
    bio: "",
    preferredAudio: "sub",
    preferredProvider: "vidrift",
    autoNext: true,
    themePreference: "dark",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile/preferences")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setPrefs({
            name: d.user.name || "",
            bio: d.user.bio || "",
            preferredAudio: d.user.preferredAudio === "dub" ? "dub" : "sub",
            preferredProvider: ["vidrift", "vidnest", "megaplay"].includes(d.user.preferredProvider) ? d.user.preferredProvider : "vidrift",
            autoNext: d.user.autoNext !== false,
            themePreference: ["dark", "light", "system"].includes(d.user.themePreference) ? d.user.themePreference : "dark",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || "Could not save settings.");
        return;
      }
      if (prefs.themePreference === "system") {
        localStorage.removeItem("mranime-theme");
        document.documentElement.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches);
      } else {
        localStorage.setItem("mranime-theme", prefs.themePreference);
        document.documentElement.classList.toggle("dark", prefs.themePreference === "dark");
      }
      setMessage("Settings saved.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="skeleton h-64 rounded-2xl" />;

  return (
    <form onSubmit={save} className="card-surface space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold">Profile & Preferences</h2>
        <p className="mt-1 text-sm text-muted-foreground">Manage your profile details and playback defaults. Preferences are saved to your account.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Display name</label>
          <input className="input" value={prefs.name} onChange={(e) => setPrefs({ ...prefs, name: e.target.value })} maxLength={60} />
        </div>
        <div>
          <label className="label">Theme preference</label>
          <select className="input" value={prefs.themePreference} onChange={(e) => setPrefs({ ...prefs, themePreference: e.target.value as Prefs["themePreference"] })}>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label">Bio</label>
        <textarea className="input min-h-24 resize-y" value={prefs.bio} onChange={(e) => setPrefs({ ...prefs, bio: e.target.value })} maxLength={300} placeholder="Tell other fans a bit about yourself..." />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Default audio</label>
          <select className="input" value={prefs.preferredAudio} onChange={(e) => setPrefs({ ...prefs, preferredAudio: e.target.value as Prefs["preferredAudio"] })}>
            <option value="sub">Sub</option>
            <option value="dub">Dub</option>
          </select>
        </div>
        <div>
          <label className="label">Default server</label>
          <select className="input" value={prefs.preferredProvider} onChange={(e) => setPrefs({ ...prefs, preferredProvider: e.target.value as Prefs["preferredProvider"] })}>
            <option value="vidrift">Vidrift</option>
            <option value="vidnest">VidNest</option>
            <option value="megaplay">MegaPlay</option>
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/70 bg-background/40 px-3 py-3 text-sm">
            <input type="checkbox" checked={prefs.autoNext} onChange={(e) => setPrefs({ ...prefs, autoNext: e.target.checked })} className="accent-violet-500" />
            Auto-play next episode
          </label>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="btn-gradient">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save settings
        </button>
        {message && <p className="text-sm text-muted-foreground">{message}</p>}
      </div>
    </form>
  );
}
