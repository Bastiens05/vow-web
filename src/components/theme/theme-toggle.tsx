"use client";

import { Moon, Sun } from "lucide-react";
import { themeToggleLabel } from "@/lib/domain/theme";
import { useRinglinkTheme } from "@/components/theme/theme-provider";

export function ThemeToggle({ labeled = false }: { labeled?: boolean }) {
  const { enabled, theme, setTheme } = useRinglinkTheme();
  if (!enabled) return null;
  const next = theme === "dark" ? "light" : "dark";
  const label = themeToggleLabel(theme);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setTheme(next)}
      className={
        labeled
          ? "inline-flex min-h-12 items-center gap-3 rounded-full border border-line bg-paper px-4 text-sm font-medium text-ink"
          : "inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      }
    >
      {theme === "dark" ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
      {labeled ? <span>{theme === "dark" ? "Mode clair" : "Mode sombre"}</span> : null}
    </button>
  );
}
