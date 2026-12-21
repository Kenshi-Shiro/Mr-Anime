import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ProfileTabs } from "@/components/profile-tabs";

export default async function ProfileLayout({ children }: { children: React.ReactNode }) {
  const session = await auth().catch(() => null);
  if (!session?.user) redirect("/login?callbackUrl=/profile");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6 sm:pt-32">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-brand-gradient text-2xl font-extrabold text-white shadow-glow">
          {session.user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={session.user.image} alt="" className="h-full w-full object-cover" />
          ) : (
            (session.user.name || session.user.email || "U")[0].toUpperCase()
          )}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{session.user.name || "Anime Fan"}</h1>
          <p className="text-sm text-muted-foreground">{session.user.email}</p>
        </div>
        <span className="ml-auto rounded-full border border-border bg-card/60 px-3 py-1 text-xs capitalize text-muted-foreground">
          {session.user.role.toLowerCase()}
        </span>
      </div>
      <ProfileTabs />
      <div className="mt-8">{children}</div>
    </div>
  );
}
