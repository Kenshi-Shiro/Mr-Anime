import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Database, ListVideo, Users, MessageSquare, Flag, Star, ShieldCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/anime", label: "Anime Library", icon: Database },
  { href: "/admin/episodes", label: "Episodes", icon: ListVideo },
  { href: "/admin/featured", label: "Featured Slider", icon: Star },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/comments", label: "Comments", icon: MessageSquare },
  { href: "/admin/reports", label: "Reports", icon: Flag },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth().catch(() => null);
  if (!session?.user) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "ADMIN") redirect("/");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6 sm:pt-32">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient shadow-glow">
          <ShieldCheck className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">Admin Control</h1>
          <p className="text-xs text-muted-foreground">Manage Mr.Anime content and community</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto lg:sticky lg:top-28 lg:h-fit lg:flex-col lg:overflow-visible">
          {links.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? href === "/admin" : typeof window !== "undefined" ? false : false;
            return (
              <AdminLink key={href} href={href} label={label} icon={Icon} />
            );
          })}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

function AdminLink({ href, label, icon: Icon }: { href: string; label: string; icon: typeof LayoutDashboard }) {
  return (
    <Link href={href} className="btn-ghost !justify-start !py-2.5 text-sm">
      <Icon className="h-4 w-4 shrink-0" /> {label}
    </Link>
  );
}
