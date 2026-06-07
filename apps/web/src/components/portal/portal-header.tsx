"use client";

import { Bell, Calendar, HelpCircle } from "lucide-react";
import Link from "next/link";

import { GlobalSearch } from "@/components/portal/global-search";
import { ThemeToggle } from "@/components/portal/theme-toggle";

type PortalHeaderProps = {
  title: string;
  subtitle?: string;
  unreadAlerts?: number;
  profileEmail?: string | null;
  supportEmail?: string | null;
};

export function PortalHeader({
  title,
  subtitle,
  unreadAlerts = 0,
  profileEmail,
  supportEmail,
}: PortalHeaderProps) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const fmt = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const dateRange = `${fmt(weekAgo)} - ${fmt(now)}, ${now.getFullYear()}`;

  return (
    <header className="sticky top-0 z-10 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="flex flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle ? (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <GlobalSearch />

          <Link
            href="/admin/notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input hover:bg-muted"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadAlerts > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
                {unreadAlerts > 9 ? "9+" : unreadAlerts}
              </span>
            ) : null}
          </Link>

          {supportEmail ? (
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input hover:bg-muted"
              aria-label="Help"
              title={`Contact ${supportEmail}`}
            >
              <HelpCircle className="h-4 w-4" />
            </a>
          ) : (
            <Link
              href="/admin/settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input hover:bg-muted"
              aria-label="Help"
              title="Settings"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>
          )}

          <div className="hidden items-center gap-2 rounded-lg border border-input px-3 py-1.5 text-sm text-muted-foreground lg:flex">
            <Calendar className="h-4 w-4" />
            {dateRange}
          </div>

          <ThemeToggle />

          <div
            className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700"
            title={profileEmail ?? undefined}
          >
            {(profileEmail ?? "A").charAt(0).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
