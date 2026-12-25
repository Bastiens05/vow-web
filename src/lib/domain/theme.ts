export const THEME_COOKIE = "ringlink_theme";

export type RinglinkTheme = "dark" | "light";

export function parseRinglinkTheme(value: string | null | undefined): RinglinkTheme {
  return value === "light" ? "light" : "dark";
}

export function themeToggleLabel(theme: RinglinkTheme) {
  return theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre";
}
