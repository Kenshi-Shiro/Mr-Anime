import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border/60 py-10 pb-24 md:pb-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Discover, track, and stream anime in one premium place. Metadata provided by AniList.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted-foreground">
          <Link href="/browse" className="hover:text-primary">Browse</Link>
          <Link href="/schedule" className="hover:text-primary">Schedule</Link>
          <Link href="/profile" className="hover:text-primary">My List</Link>
          <a href="https://anilist.co" target="_blank" rel="noreferrer" className="hover:text-primary">AniList</a>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-7xl px-4 text-xs text-muted-foreground sm:px-6">
        © {new Date().getFullYear()} Mr.Anime. Built for anime lovers.
      </div>
    </footer>
  );
}
