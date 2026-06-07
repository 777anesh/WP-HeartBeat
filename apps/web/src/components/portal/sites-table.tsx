"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Columns3,
  MoreHorizontal,
  Plus,
  Search,
} from "lucide-react";

import { SiteActionsMenu } from "@/components/admin/site-actions-menu";
import { useOrg } from "@/components/portal/org-context";
import { PerformanceRing } from "@/components/portal/performance-ring";
import { Sparkline } from "@/components/portal/sparkline";
import { StatusBadge } from "@/components/portal/status-badge";
import type { DashboardSite, SiteDisplayStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

type ClientOption = { id: string; name: string };

type SitesTableProps = {
  sites: DashboardSite[];
  clients?: ClientOption[];
};

type TabKey = "all" | SiteDisplayStatus;

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "up", label: "Up" },
  { key: "degraded", label: "Degraded" },
  { key: "down", label: "Down" },
  { key: "disconnected", label: "Disconnected" },
];

const PAGE_SIZE = 7;

function formatRelativeTime(iso: string | null) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function SitesTable({ sites, clients = [] }: SitesTableProps) {
  const { isAdmin } = useOrg();
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    return sites.reduce(
      (acc, site) => {
        acc.all += 1;
        acc[site.displayStatus] += 1;
        return acc;
      },
      { all: 0, up: 0, down: 0, degraded: 0, disconnected: 0 }
    );
  }, [sites]);

  const filtered = useMemo(() => {
    return sites.filter((site) => {
      const matchesTab = tab === "all" || site.displayStatus === tab;
      const query = search.toLowerCase();
      const matchesSearch =
        !query ||
        site.name.toLowerCase().includes(query) ||
        site.url.toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });
  }, [sites, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="rounded-xl border border-border/80 bg-card shadow-sm">
      <div className="flex flex-col gap-4 border-b border-border/80 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setPage(1);
              }}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                tab === item.key
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              {item.label} ({counts[item.key]})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search sites..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="h-9 w-48 rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-input px-3 text-sm text-muted-foreground"
          >
            <Columns3 className="h-4 w-4" />
            Columns
          </button>
          <Link
            href="/admin/sites"
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Add Site
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-border/80 text-left text-xs text-muted-foreground">
              <th className="px-4 py-3 font-medium">Site</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Uptime (7d)</th>
              <th className="px-4 py-3 font-medium">Response Time</th>
              <th className="px-4 py-3 font-medium">Performance (Mobile)</th>
              <th className="px-4 py-3 font-medium">Last Check</th>
              <th className="px-4 py-3 font-medium">Alerts</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                  No sites found.{" "}
                  <Link href="/admin/sites" className="text-primary hover:underline">
                    Add your first site
                  </Link>
                </td>
              </tr>
            ) : (
              paged.map((site) => (
                <tr
                  key={site.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/30"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                        <Image src="/logo.png" alt="" width={20} height={20} />
                      </div>
                      <div>
                        <p className="font-medium">{site.name}</p>
                        <p className="text-xs text-muted-foreground">{site.url}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={site.displayStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {site.uptimePercent7d != null
                          ? `${site.uptimePercent7d}%`
                          : "—"}
                      </span>
                      <Sparkline
                        data={site.uptimeTrend}
                        color={
                          site.displayStatus === "down" ? "#ef4444" : "#22c55e"
                        }
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {site.responseTimeMs != null
                      ? `${site.responseTimeMs}ms`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <PerformanceRing score={site.performanceScore} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatRelativeTime(site.lastCheckAt)}
                  </td>
                  <td className="px-4 py-3">
                    {site.alertCount > 0 ? (
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-medium text-amber-800">
                        {site.alertCount}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin ? (
                      <SiteActionsMenu
                        siteId={site.id}
                        siteName={site.name}
                        siteUrl={site.url}
                        status={site.rawStatus ?? "active"}
                        clientId={site.clientId ?? null}
                        clients={clients}
                      />
                    ) : (
                      <Link
                        href="/admin/sites"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                        aria-label="View site"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-border/80 px-4 py-3 text-sm text-muted-foreground">
        <p>
          Showing {(currentPage - 1) * PAGE_SIZE + (paged.length ? 1 : 0)} to{" "}
          {(currentPage - 1) * PAGE_SIZE + paged.length} of {filtered.length} sites
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(
            (num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg text-sm",
                  currentPage === num
                    ? "bg-emerald-50 font-medium text-emerald-700"
                    : "hover:bg-muted"
                )}
              >
                {num}
              </button>
            )
          )}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
