import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";

type StatusPageProps = {
  params: { slug: string };
};

function statusColor(status: string) {
  if (status === "up") return "bg-emerald-500";
  if (status === "down") return "bg-red-500";
  if (status === "degraded") return "bg-amber-500";
  return "bg-slate-400";
}

function statusLabel(status: string) {
  if (status === "up") return "Operational";
  if (status === "down") return "Down";
  if (status === "degraded") return "Degraded";
  return "Unknown";
}

function formatDuration(seconds: number | null) {
  if (seconds == null) return "Ongoing";
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

export default async function PublicStatusPage({ params }: StatusPageProps) {
  const admin = createAdminClient();

  const { data: org } = await admin
    .from("organizations")
    .select(
      "id, name, slug, status_page_enabled, white_label_enabled, brand_name, brand_logo_url"
    )
    .eq("slug", params.slug)
    .maybeSingle();

  if (!org || org.status_page_enabled === false) {
    notFound();
  }

  const brandName =
    org.white_label_enabled && org.brand_name ? org.brand_name : org.name;

  const { data: sites } = await admin
    .from("sites")
    .select("id, name, url, uptime_status, last_uptime_at")
    .eq("organization_id", org.id)
    .eq("status", "active")
    .order("name");

  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: incidents } = await admin
    .from("uptime_incidents")
    .select("id, site_id, started_at, ended_at, duration_seconds, sites(name)")
    .eq("organization_id", org.id)
    .gte("started_at", since30d)
    .order("started_at", { ascending: false })
    .limit(10);

  const upCount = (sites ?? []).filter((s) => s.uptime_status === "up").length;
  const total = sites?.length ?? 0;

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <header className="border-b border-border/80 bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            {org.brand_logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={org.brand_logo_url}
                alt={brandName}
                width={32}
                height={32}
                className="rounded"
              />
            ) : (
              <Image src="/logo.png" alt={brandName} width={32} height={32} />
            )}
            <div>
              <p className="font-semibold">{brandName}</p>
              <p className="text-xs text-muted-foreground">Service status</p>
            </div>
          </div>
          <Link
            href="/login"
            className="text-sm text-primary hover:underline"
          >
            Agency login
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-6 py-10">
        <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm">
          <p className="text-sm text-muted-foreground">Overall</p>
          <p className="mt-1 text-2xl font-bold">
            {upCount === total && total > 0
              ? "All systems operational"
              : `${upCount} of ${total} sites operational`}
          </p>
        </div>

        <section>
          <h2 className="mb-4 text-lg font-semibold">Sites</h2>
          <div className="divide-y divide-border/80 rounded-xl border border-border/80 bg-card">
            {(sites ?? []).map((site) => (
              <div
                key={site.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="font-medium">{site.name}</p>
                  <p className="text-sm text-muted-foreground">{site.url}</p>
                </div>
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${statusColor(site.uptime_status)}`}
                  />
                  {statusLabel(site.uptime_status)}
                </span>
              </div>
            ))}
            {!sites?.length ? (
              <p className="px-5 py-4 text-sm text-muted-foreground">
                No active sites monitored.
              </p>
            ) : null}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-semibold">Recent incidents (30 days)</h2>
          <div className="divide-y divide-border/80 rounded-xl border border-border/80 bg-card">
            {(incidents ?? []).length > 0 ? (
              incidents!.map((incident) => {
                const site = Array.isArray(incident.sites)
                  ? incident.sites[0]
                  : incident.sites;
                return (
                  <div key={incident.id} className="px-5 py-4">
                    <p className="font-medium">{site?.name ?? "Site"}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(incident.started_at).toLocaleString()}
                      {incident.ended_at
                        ? ` → ${new Date(incident.ended_at).toLocaleString()}`
                        : " → ongoing"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Duration: {formatDuration(incident.duration_seconds)}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="px-5 py-4 text-sm text-muted-foreground">
                No incidents in the last 30 days.
              </p>
            )}
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Powered by{" "}
          <Link href="/" className="text-primary hover:underline">
            WP Client Monitor
          </Link>
        </p>
      </main>
    </div>
  );
}
