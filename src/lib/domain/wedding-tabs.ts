import { getTrade } from "@/trades";

export const WEDDING_TABS = [
  { id: "apercu", label: "Aperçu", suffix: "" },
  { id: "devis", label: "Devis & factures", suffix: "/devis" },
  { id: "documents", label: "Documents", suffix: "/documents" },
  { id: "planning", label: "Planning du jour J", suffix: "/jour" },
  { id: "reperage", label: "Repérage", suffix: "/reperage" },
  { id: "galerie", label: "Galerie & livraison", suffix: "/galerie" },
  { id: "messages", label: "Messages", suffix: "/messages" },
  { id: "equipe", label: "Équipe", suffix: "/equipe" },
] as const;

export function weddingTabsFor(category: string | null | undefined) {
  return getTrade(category).wedding.tabs;
}

export function weddingTabId(
  path: string,
  weddingId: string,
  tabs: readonly { id: string; suffix: string }[] = WEDDING_TABS,
): string {
  const base = `/mariage/${weddingId}`;
  if (path === base || path === `${base}/`) return "apercu";
  if (path.startsWith(`${base}/devis`)) return "devis";
  if (path.startsWith(`${base}/documents`) || path.startsWith(`${base}/autorisations`)) return "documents";
  if (path.startsWith(`${base}/jour`) || path.startsWith(`${base}/planning`)) return "planning";
  if (path.startsWith(`${base}/reperage`)) return "reperage";
  if (path.startsWith(`${base}/galerie`) || path.startsWith(`${base}/livraison`)) return "galerie";
  const extra = tabs.find((tab) => tab.suffix && tab.suffix !== "/devis" && tab.suffix !== "/documents" && tab.suffix !== "/jour" && tab.suffix !== "/reperage" && tab.suffix !== "/galerie" && tab.suffix !== "/messages" && tab.suffix !== "/equipe" && path.startsWith(`${base}${tab.suffix}`));
  if (extra) return extra.id;
  if (path.startsWith(`${base}/pratique`)) return tabs.find((tab) => tab.suffix === "/pratique")?.id ?? "pratique";
  if (path.startsWith(`${base}/messages`)) return "messages";
  if (path.startsWith(`${base}/equipe`)) return "equipe";
  return "apercu";
}
