import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileTabs } from "@/components/profile-tabs";

export default async function ProfileLayout({ children }: { children: React.ReactNode }) {
  const session = await auth().catch(() => null);
  if (!session?.user) redirect("/login?callbackUrl=/profile");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, image: true, bio: true, role: true },
  }).catch(() => null);

  const name = user?.name || session.user.name || "Anime Fan";
  const email = user?.email || session.user.email || "";
  const image = user?.image || session.user.image;
  const bio = user?.bio;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-28 sm:px-6 sm:pt-32">
      <div className="card-surface mb-6 overflow-hidden">
        <div className="h-24 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,.45),_transparent_60%),linear-gradient(90deg,rgba(109,40,217,.35),rgba(236,72,153,.2))]" />
        <div className="-mt-10 flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-6">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-brand-gradient text-2xl font-extrabold text-white shadow-glow">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="h-full w-full object-cover" />
            ) : (
              (name || email || "U")[0].toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-extrabold">{name}</h1>
              <span className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] capitalize text-muted-foreground">
                {(user?.role || session.user.role).toLowerCase()}
              </span>
            </div>
            <p className="truncate text-sm text-muted-foreground">{email}</p>
            {bio ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{bio}</p> : <p className="mt-2 text-sm text-muted-foreground">Manage your watchlist, favorites, history, and playback preferences.</p>}
          </div>
        </div>
      </div>
      <ProfileTabs />
      <div className="mt-8">{children}</div>
    </div>
  );
}
