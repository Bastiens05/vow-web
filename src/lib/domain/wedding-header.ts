export type WeddingHeaderMode = "hero" | "thread" | "title" | "quiet";

const OWN_TITLE = new Set(["documents", "budget", "devis", "carte", "brief", "pratique", "musique", "invites"]);

export function weddingHeaderMode(path: string, weddingId: string): WeddingHeaderMode {
  if (path === `/mariage/${weddingId}`) return "quiet";
  if (path.startsWith(`/mariage/${weddingId}/messages`)) return "thread";
  const section = path.slice(`/mariage/${weddingId}/`.length).split("/")[0]?.split("?")[0] ?? "";
  if (section) return "quiet";
  if (OWN_TITLE.has(section)) return "quiet";
  return "title";
}

export function weddingHomeLink(path: string, weddingId: string): string | null {
  if (!path.startsWith(`/mariage/${weddingId}/`)) return null;
  return `/mariage/${weddingId}`;
}
