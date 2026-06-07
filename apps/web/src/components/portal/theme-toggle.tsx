"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

type Theme = "light" | "dark" | "system";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("wpcm-theme") as Theme | null;
    if (stored) setTheme(stored);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const resolved =
      theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    root.classList.toggle("dark", resolved === "dark");
    localStorage.setItem("wpcm-theme", theme);
  }, [theme]);

  const icons = { light: Sun, dark: Moon, system: Monitor };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-input px-3 text-sm hover:bg-muted"
      >
        {(() => {
          const Icon = icons[theme];
          return <Icon className="h-4 w-4" />;
        })()}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-lg border border-border bg-card p-1 shadow-lg">
          {(["light", "dark", "system"] as Theme[]).map((option) => {
            const Icon = icons[option];
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setTheme(option);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm capitalize hover:bg-muted",
                  theme === option && "bg-emerald-50 text-emerald-700"
                )}
              >
                <Icon className="h-4 w-4" />
                {option}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
