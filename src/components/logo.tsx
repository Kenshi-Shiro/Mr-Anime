import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, showDot = true }: { className?: string; showDot?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-baseline gap-0.5", className)} aria-label="Mr.Anime home">
      <span className="logo-text text-xl font-extrabold tracking-tight sm:text-2xl">Mr.</span>
      <span className="logo-text text-xl font-extrabold tracking-tight sm:text-2xl">Anime</span>
      {showDot && (
        <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-500 to-pink-500 shadow-glow transition-transform group-hover:scale-150" />
      )}
    </Link>
  );
}
