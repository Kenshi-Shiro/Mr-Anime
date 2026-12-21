"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Send, MessageCircle } from "lucide-react";

type Comment = {
  id: string;
  content: string;
  createdAt: string;
  user: { name: string | null; image: string | null };
};

export function CommentsSection({ animeId, episodeId }: { animeId: string; episodeId?: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const url = episodeId ? `/api/comments?episodeId=${episodeId}` : `/api/comments?animeId=${animeId}`;

  useEffect(() => {
    fetch(url)
      .then((r) => r.json())
      .then((d) => setComments(d.comments || []))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  }, [url]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId, episodeId, content: content.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((c) => [data.comment, ...c]);
        setContent("");
        router.refresh();
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="section-title">Comments</h2>
      <form onSubmit={submit} className="card-surface flex gap-3 p-3">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={session?.user ? "Share your thoughts..." : "Sign in to join the conversation..."}
          rows={2}
          maxLength={1000}
          className="input resize-none !border-0 !bg-transparent"
        />
        <button type="submit" disabled={posting || !content.trim()} className="btn-gradient !px-4">
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Post</span>
        </button>
      </form>

      <div className="mt-4 space-y-3">
        {loading ? (
          [0, 1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)
        ) : comments.length === 0 ? (
          <div className="card-surface flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
            <MessageCircle className="h-8 w-8" />
            <p className="text-sm">No comments yet. Be the first!</p>
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="card-surface flex gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-gradient text-xs font-bold text-white">
                {c.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.user.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  (c.user.name || "U")[0].toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{c.user.name || "Anonymous"}</span>
                  <span className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{c.content}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
