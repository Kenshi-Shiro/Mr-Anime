"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, History, ListChecks, Settings, User } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/profile", label: "Overview", icon: User },
  { href: "/profile/watchlist", label: "Watchlist", icon: ListChecks },
  { href: "/profile/favorites", label: "Favorites", icon: Heart },
  { href: "/profile/history", label: "History", icon: History },
  { href: "/profile/settings", label: "Settings", icon: Settings },
];

export function ProfileTabs() {
  const pathname = usePathname();
  return (
    <nav className="no-scrollbar flex gap-2 overflow-x-auto">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
