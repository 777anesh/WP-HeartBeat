"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Building2,
  ChevronDown,
  FileText,
  ClipboardList,
  Globe,
  LayoutDashboard,
  Palette,
  Plug,
  Settings,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

type SidebarProps = {
  profileEmail: string | null;
  profileName: string | null;
  unreadAlerts: number;
  siteCount: number;
  siteLimit?: number;
  planName?: string;
  brandName?: string;
  brandLogoUrl?: string | null;
  isAdmin?: boolean;
};

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  soon?: boolean;
  adminOnly?: boolean;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const NAV: NavSection[] = [
  {
    title: "MONITORING",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { label: "Sites", href: "/admin/sites", icon: Globe },
      { label: "Forms", href: "/admin/forms", icon: ClipboardList },
      { label: "Uptime Monitor", href: "/admin/uptime", icon: Activity },
      { label: "Performance", href: "/admin/performance", icon: Activity },
      {
        label: "Alerts",
        href: "/admin/notifications",
        icon: Bell,
      },
    ],
  },
  {
    title: "REPORTS",
    items: [
      { label: "Reports", href: "/admin/reports", icon: FileText },
      { label: "Generate Report", href: "/admin/sites", icon: FileText },
      { label: "Report Settings", href: "/admin/reports/settings", icon: Settings, adminOnly: true },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Clients", href: "/admin/clients", icon: Building2, adminOnly: true },
      { label: "Team", href: "/admin/team", icon: Users, adminOnly: true },
      { label: "White-Label", href: "/admin/settings/white-label", icon: Palette, adminOnly: true },
    ],
  },
  {
    title: "SETTINGS",
    items: [
      { label: "Integrations", href: "/admin/settings/integrations", icon: Plug, adminOnly: true },
      { label: "Settings", href: "/admin/settings", icon: Settings, adminOnly: true },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href) && href !== "#";
}

export function Sidebar({
  profileEmail,
  profileName,
  unreadAlerts,
  siteCount,
  siteLimit = 30,
  planName = "Agency Plan",
  brandName = "WP Client Monitor",
  brandLogoUrl = null,
  isAdmin = true,
}: SidebarProps) {
  const pathname = usePathname();
  const usagePercent = Math.min(100, Math.round((siteCount / siteLimit) * 100));

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border/80 bg-card">
      <div className="border-b border-border/80 p-5">
        <Link href="/admin" className="flex items-center gap-3">
          {brandLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brandLogoUrl} alt={brandName} width={32} height={32} className="rounded" />
          ) : (
            <Image src="/logo.png" alt={brandName} width={32} height={32} />
          )}
          <div>
            <p className="text-sm font-semibold leading-tight">{brandName}</p>
            <p className="text-[11px] text-muted-foreground">WordPress Site Intelligence</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((section) => (
          <div key={section.title} className="mb-5">
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-wider text-muted-foreground">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                if (item.adminOnly && !isAdmin) {
                  return null;
                }

                const active = isActive(pathname, item.href);
                const badge =
                  item.label === "Alerts" && unreadAlerts > 0
                    ? unreadAlerts
                    : item.badge;

                const content = (
                  <>
                    <item.icon
                      className={cn(
                        "h-4 w-4",
                        active ? "text-emerald-600" : "text-muted-foreground"
                      )}
                    />
                    <span className="flex-1">{item.label}</span>
                    {badge ? (
                      <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : null}
                    {item.soon ? (
                      <span className="text-[10px] text-muted-foreground">Soon</span>
                    ) : null}
                  </>
                );

                if (item.soon || item.href === "#") {
                  return (
                    <li key={item.label}>
                      <span className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground/70">
                        {content}
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-emerald-50 font-medium text-emerald-700"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      {content}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-border/80 p-4">
        <div className="rounded-lg border border-border/80 bg-muted/30 p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium">{planName}</span>
            <span className="text-muted-foreground">
              {siteCount} / {siteLimit} sites
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg px-1 py-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
            {(profileName ?? profileEmail ?? "A").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {profileName ?? "Admin"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {profileEmail}
            </p>
          </div>
          <form action="/auth/signout" method="post">
            <button type="submit" aria-label="Sign out">
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
