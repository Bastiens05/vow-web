"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { THEME_COOKIE, type RinglinkTheme } from "@/lib/domain/theme";

const ThemeContext = createContext<{
  enabled: boolean;
  theme: RinglinkTheme;
  setTheme: (theme: RinglinkTheme) => void;
}>({
  enabled: false,
  theme: "dark",
  setTheme: () => undefined,
});

export function applyRinglinkTheme(theme: RinglinkTheme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  window.localStorage.setItem(THEME_COOKIE, theme);
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeProvider({
  enabled,
  initialTheme,
  children,
}: {
  enabled: boolean;
  initialTheme: RinglinkTheme;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<RinglinkTheme>(initialTheme);

  useEffect(() => {
    if (!enabled) return;
    window.localStorage.setItem(THEME_COOKIE, initialTheme);
    setThemeState(initialTheme);
  }, [enabled, initialTheme]);

  const value = useMemo(
    () => ({
      enabled,
      theme,
      setTheme: (next: RinglinkTheme) => {
        applyRinglinkTheme(next);
        setThemeState(next);
      },
    }),
    [enabled, theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useRinglinkTheme() {
  return useContext(ThemeContext);
}
