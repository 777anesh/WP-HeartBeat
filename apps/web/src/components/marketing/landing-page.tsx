import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bell,
  Check,
  ClipboardList,
  FileText,
  Globe,
  Shield,
} from "lucide-react";

const PACKAGES = [
  {
    name: "Starter",
    price: "$29",
    period: "/month",
    sites: "5 sites",
    description: "Solo freelancers monitoring a handful of client sites.",
    features: [
      "Uptime monitoring (5 min)",
      "Daily PageSpeed checks",
      "Monthly PDF reports",
      "Email & in-app alerts",
      "WP Heartbeat plugin",
    ],
    highlighted: false,
  },
  {
    name: "Agency",
    price: "$79",
    period: "/month",
    sites: "30 sites",
    description: "Growing agencies managing WordPress clients at scale.",
    features: [
      "Everything in Starter",
      "Form monitoring (CF7 / WPForms)",
      "Auto monthly reports",
      "Slack integrations",
      "Team members & clients",
      "Public status page",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    sites: "100+ sites",
    description: "Large agencies needing white-label and priority support.",
    features: [
      "Everything in Agency",
      "White-label portal branding",
      "Custom site limits",
      "Dedicated onboarding",
      "Priority support",
    ],
    highlighted: false,
  },
];

const FEATURES = [
  {
    icon: Activity,
    title: "Uptime & heartbeat",
    description:
      "HTTP checks every 5 minutes plus WP Heartbeat plugin signals from each WordPress site.",
  },
  {
    icon: BarChart3,
    title: "Performance & SEO",
    description:
      "Daily PageSpeed snapshots and on-page SEO audits with month-over-month narratives.",
  },
  {
    icon: FileText,
    title: "Monthly PDF reports",
    description:
      "Auto-generated client-ready reports with intelligent summaries — no LLM API required.",
  },
  {
    icon: ClipboardList,
    title: "Form monitoring",
    description:
      "Detect broken contact forms before clients notice. CF7 and WPForms supported.",
  },
  {
    icon: Bell,
    title: "Smart alerts",
    description:
      "In-app, email, and Slack notifications for downtime, performance drops, and forms.",
  },
  {
    icon: Globe,
    title: "Public status page",
    description:
      "Share a branded /status page so clients can check uptime without emailing you.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/logo.png" alt="WP Client Monitor" width={36} height={36} />
            <div>
              <p className="text-sm font-semibold">WP Client Monitor</p>
              <p className="text-[11px] text-muted-foreground">
                WordPress Site Intelligence
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Log in
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border/80">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-50/80 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="max-w-2xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <Shield className="h-3.5 w-3.5" />
              Built for WordPress agencies
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Monitor every client site.{" "}
              <span className="text-emerald-600">Prove your value.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Uptime, performance, SEO, forms, and monthly PDF reports — one
              portal for your agency. Install WP Heartbeat on client sites and
              let the dashboard do the rest.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Start monitoring
              </Link>
              <Link
                href="#pricing"
                className="inline-flex h-11 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium hover:bg-accent"
              >
                View packages
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-2 text-center text-2xl font-bold">
          Everything you need to manage client sites
        </h2>
        <p className="mb-10 text-center text-muted-foreground">
          Stop juggling plugins and spreadsheets. One intelligence layer for
          your whole portfolio.
        </p>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-border/80 bg-card p-6 shadow-sm"
            >
              <feature.icon className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="border-t border-border/80 bg-muted/30 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-2 text-center text-2xl font-bold">Packages</h2>
          <p className="mb-10 text-center text-muted-foreground">
            Choose a plan that fits your agency. Log in to configure your site
            limit in settings.
          </p>
          <div className="grid gap-6 lg:grid-cols-3">
            {PACKAGES.map((pkg) => (
              <div
                key={pkg.name}
                className={`relative flex flex-col rounded-xl border bg-card p-6 shadow-sm ${
                  pkg.highlighted
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-border/80"
                }`}
              >
                {pkg.highlighted ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-medium text-white">
                    Most popular
                  </span>
                ) : null}
                <h3 className="text-lg font-semibold">{pkg.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{pkg.sites}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{pkg.price}</span>
                  {pkg.period ? (
                    <span className="text-sm text-muted-foreground">
                      {pkg.period}
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {pkg.description}
                </p>
                <ul className="mt-6 flex-1 space-y-2">
                  {pkg.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={`mt-6 inline-flex h-10 w-full items-center justify-center rounded-md text-sm font-medium ${
                    pkg.highlighted
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-input bg-background hover:bg-accent"
                  }`}
                >
                  {pkg.name === "Enterprise" ? "Contact us" : "Get started"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold">Ready to go live?</h2>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Sign in to your agency dashboard, add a site, install WP Heartbeat on
          the client WordPress site, and monitoring starts automatically.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Log in to dashboard
        </Link>
      </section>

      <footer className="border-t border-border/80 py-8 text-center text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} WP Client Monitor · WordPress Site Intelligence</p>
      </footer>
    </div>
  );
}
