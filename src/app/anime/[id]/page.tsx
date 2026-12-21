import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Calendar, Film, Clock, Play, Users, AlertCircle } from "lucide-react";
import { getAnimeDetail } from "@/lib/catalog";
import { AnimeCard } from "@/components/anime-card";
import { AnimeActions } from "@/components/anime-actions";
import { CommentsSection } from "@/components/comments-section";
import { getDisplayTitle, stripHtml } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await getAnimeDetail(Number(id));
    if (!data) return { title: "Anime not found" };
    const title = getDisplayTitle(data.anime);
    return {
      title,
      description: stripHtml(data.anime.description).slice(0, 160),
      openGraph: { title, images: data.anime.bannerImage ? [data.anime.bannerImage] : undefined },
    };
  } catch {
    return { title: "Anime" };
  }
}

function InfoPill({ icon: Icon, label, value }: { icon: typeof Star; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2">
      <Icon className="h-4 w-4 text-primary" />
      <div>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-xs font-semibold capitalize">{value}</p>
      </div>
    </div>
  );
}

export default async function AnimeDetailPage({ params }: Props) {
  const { id } = await params;
  const animeId = Number(id);
  if (!Number.isFinite(animeId)) notFound();

  let data;
  try {
    data = await getAnimeDetail(animeId);
  } catch {
    data = null;
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-40 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Unable to load this anime</h1>
        <p className="mt-2 text-muted-foreground">AniList may be temporarily unavailable. Please try again shortly.</p>
        <Link href="/" className="btn-gradient mt-6">Back to home</Link>
      </div>
    );
  }

  const { anime, characters, relations, recommendations, episodes } = data;
  const title = getDisplayTitle(anime);
  const altTitle = anime.titleRomaji !== title ? anime.titleRomaji : anime.titleNative;

  return (
    <div>
      {/* Banner */}
      <div className="relative h-[42vh] min-h-[320px] w-full">
        {anime.bannerImage && (
          <Image src={anime.bannerImage} alt="" fill priority sizes="100vw" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/20" />
      </div>

      <div className="relative z-10 mx-auto -mt-40 max-w-7xl px-4 pb-10 sm:px-6 sm:-mt-48">
        <div className="flex flex-col gap-6 md:flex-row md:items-end">
          <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-2xl border border-white/10 shadow-2xl sm:w-52">
            {anime.coverImage ? (
              <Image src={anime.coverImage} alt={title} fill sizes="208px" className="object-cover" priority />
            ) : null}
          </div>

          <div className="min-w-0 flex-1 pb-2">
            {altTitle && <p className="mb-1 text-sm font-medium text-primary">{altTitle}</p>}
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight drop-shadow-lg sm:text-5xl">{title}</h1>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {anime.averageScore != null && (
                <span className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-sm font-semibold text-amber-400">
                  <Star className="h-4 w-4 fill-current" /> {(anime.averageScore / 10).toFixed(1)} / 10
                </span>
              )}
              {anime.format && <span className="rounded-full bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary">{anime.format}</span>}
              {anime.status && <span className="rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs capitalize text-muted-foreground">{anime.status.replace(/_/g, " ")}</span>}
              {anime.isAdult && <span className="rounded-full bg-red-500/20 px-3 py-1.5 text-xs text-red-400">18+</span>}
            </div>

            <p className="mt-4 line-clamp-4 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {stripHtml(anime.description) || "No description available for this anime."}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {anime.genres.map((genre) => (
                <Link key={genre} href={`/browse?genres=${encodeURIComponent(genre)}`} className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary">
                  {genre}
                </Link>
              ))}
            </div>

            <div className="mt-5"><AnimeActions animeId={anime.localId || String(anime.anilistId)} /></div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <InfoPill icon={Calendar} label="Season" value={anime.season ? `${anime.season.charAt(0)}${anime.season.slice(1).toLowerCase()} ${anime.seasonYear ?? ""}` : "—"} />
          <InfoPill icon={Film} label="Episodes" value={String(anime.episodesCount ?? "?")} />
          <InfoPill icon={Clock} label="Duration" value={anime.duration ? `${anime.duration} min` : "—"} />
          {anime.studios.length > 0 && <InfoPill icon={Users} label="Studio" value={anime.studios[0]} />}
          {anime.nextAiringAt && (
            <InfoPill
              icon={Calendar}
              label={`Next: Ep ${anime.nextAiringEpisode ?? "?"}`}
              value={new Date(anime.nextAiringAt).toLocaleDateString()}
            />
          )}
        </div>

        {anime.trailerUrl && (
          <a href={anime.trailerUrl} target="_blank" rel="noreferrer" className="btn-ghost mt-4 text-sm">
            <Play className="h-4 w-4" /> Watch Trailer
          </a>
        )}

        {/* Episodes */}
        <section className="mt-12">
          <h2 className="section-title">Episodes</h2>
          {episodes.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {episodes.map((ep) => (
                <Link
                  key={ep.id}
                  href={`/watch/${ep.id}`}
                  className="card-surface group flex flex-col overflow-hidden transition-all hover:-translate-y-1 hover:border-primary/50"
                >
                  <div className="relative aspect-video bg-muted">
                    {ep.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ep.thumbnail} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl font-bold text-muted-foreground/40">{ep.number}</div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <Play className="h-8 w-8 fill-white text-white" />
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-1 text-xs font-semibold">Episode {ep.number}</p>
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">{ep.title || `${ep.serverCount} server${ep.serverCount !== 1 ? "s" : ""}`}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card-surface flex flex-col items-center gap-2 px-6 py-12 text-center">
              <Film className="h-10 w-10 text-muted-foreground" />
              <h3 className="font-semibold">No episodes available yet</h3>
              <p className="max-w-sm text-sm text-muted-foreground">
                Episodes are added manually by our admins. Check back soon or follow this anime on AniList.
              </p>
            </div>
          )}
        </section>

        {characters.length > 0 && (
          <section className="mt-12">
            <h2 className="section-title">Characters</h2>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
              {characters.map((char, i) => (
                <div key={`${char.name}-${i}`} className="card-surface w-36 shrink-0 overflow-hidden text-center">
                  <div className="relative aspect-[3/4] bg-muted">
                    {char.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={char.image} alt={char.name} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl text-muted-foreground/40">?</div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-1 text-xs font-semibold">{char.name}</p>
                    <p className="text-[10px] text-muted-foreground">{char.role}</p>
                    {char.voiceActor && <p className="mt-1 line-clamp-1 text-[10px] text-primary">JP: {char.voiceActor}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {relations.length > 0 && (
          <section className="mt-12">
            <h2 className="section-title">Related Anime</h2>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
              {relations.map((rel, i) => (
                <div key={rel.anilistId} className="w-36 shrink-0 sm:w-40"><AnimeCard anime={rel} index={i} /></div>
              ))}
            </div>
          </section>
        )}

        {recommendations.length > 0 && (
          <section className="mt-12">
            <h2 className="section-title">You May Also Like</h2>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
              {recommendations.map((rec, i) => (
                <div key={rec.anilistId} className="w-36 shrink-0 sm:w-40"><AnimeCard anime={rec} index={i} /></div>
              ))}
            </div>
          </section>
        )}

        <CommentsSection animeId={anime.localId || String(anime.anilistId)} episodeId={undefined} />
      </div>
    </div>
  );
}
