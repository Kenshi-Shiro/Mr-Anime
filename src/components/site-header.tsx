"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Search, X, User, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme";
import { cn } from "@/lib/utils";
import type { Role } from "@prisma/client";

const nav = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse" },
  { href: "/schedule", label: "Schedule" },
];

export function SiteHeader({ role, userName }: { role?: Role | null; userName?: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="glass mx-auto flex h-14 max-w-7xl items-center gap-4 rounded-2xl px-4 sm:h-16 sm:px-6">
        <Logo />

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:text-primary",
                pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
                  ? "text-primary"
                  : "text-muted-foreground",
              )}
            >
              {item.label}
              {(pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))) && (
                <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand-gradient" />
              )}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/browse"
            aria-label="Search anime"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-card/60 transition-colors hover:bg-muted"
          >
            <Search className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          {role === "ADMIN" && (
            <Link
              href="/admin"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-card/60 transition-colors hover:bg-muted sm:flex"
              aria-label="Admin dashboard"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>
          )}
          {userName ? (
            <Link href="/profile" className="flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 text-sm font-medium hover:bg-muted">
              <User className="h-4 w-4" />
              <span className="hidden max-w-24 truncate sm:inline">{userName}</span>
            </Link>
          ) : (
            <Link href="/login" className="btn-gradient !px-4 !py-2 text-sm">
              Sign In
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-card/60 md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="glass mx-auto mt-2 max-w-7xl animate-in rounded-2xl p-2 md:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "block rounded-xl px-4 py-3 text-sm font-medium",
                pathname === item.href ? "bg-primary/10 text-primary" : "text-muted-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
          {role === "ADMIN" && (
            <Link href="/admin" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground">
              Admin Dashboard
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
