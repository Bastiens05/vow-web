export function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/connexion" ||
    pathname === "/inscription" ||
    pathname === "/inscription/bienvenue" ||
    pathname === "/mot-de-passe" ||
    pathname === "/mot-de-passe-oublie" ||
    pathname === "/bienvenue" ||
    pathname === "/cgu" ||
    pathname === "/cgv" ||
    pathname === "/tarifs" ||
    pathname === "/devenir-testeur" ||
    pathname === "/confidentialite" ||
    pathname === "/sous-traitance" ||
    pathname === "/charte-testeurs" ||
    pathname === "/texte-couples-testeurs" ||
    pathname === "/mentions-legales" ||
    pathname === "/contact" ||
    pathname.startsWith("/demande/") ||
    pathname.startsWith("/p/") ||
    pathname.startsWith("/invitation/") ||
    pathname.startsWith("/desabonnement/") ||
    pathname.startsWith("/rsvp/") ||
    pathname.startsWith("/m/") ||
    pathname.startsWith("/equipe/") ||
    pathname.startsWith("/r/") ||
    pathname.startsWith("/galerie/")
  );
}

const TOP_LEVEL = new Set([
  "/espace",
  "/mariages",
  "/demandes",
  "/messages",
  "/nouveautes",
  "/alertes",
  "/reglages",
  "/abonnement",
  "/admin",
  "/coffre-fort",
  "/agent",
  "/dossiers",
  "/urssaf",
  "/comptabilite",
  "/marketing",
  "/tresorerie",
  "/galerie",
  "/livraisons",
  "/avis",
  "/premier-rdv",
  "/musique",
  "/invites",
  "/fleurs",
]);

export function isTopLevelPath(pathname: string): boolean {
  return TOP_LEVEL.has(pathname);
}

export function needsSpaceBack(pathname: string): boolean {
  return Boolean(pathname) && !isPublicPath(pathname) && pathname !== "/espace";
}

export function backTarget(
  pathname: string,
  role: "vendor" | "couple" | null,
  actingAsCouple: boolean,
): { label: string; href: string } | null {
  if (!pathname || isPublicPath(pathname) || pathname === "/espace") return null;
  const wedding = /^\/mariage\/([^/]+)(?:\/([^/?#]+))?(?:\/([^/?#]+))?/.exec(pathname);
  if (wedding && wedding[1] !== "s") {
    const id = wedding[1];
    const section = wedding[2] ?? "";
    const couple = actingAsCouple || role === "couple";
    if (!section) {
      return couple ? { label: "Accueil", href: "/espace" } : { label: "Mariages", href: "/mariages" };
    }
    if (section === "bulle") return { label: "Documents", href: `/mariage/${id}/bulles` };
    if (section === "devis" && wedding[3]) return { label: "Devis", href: `/mariage/${id}/devis` };
    if (section === "contrat" && wedding[3] === "modeles") return { label: "Réglages", href: "/reglages?v=documents" };
    if (section === "contrat" && wedding[3]) return { label: "Documents", href: couple ? `/mariage/${id}/documents` : `/mariage/${id}/devis` };
    if (section === "catalogue") return { label: "Mariage", href: `/mariage/${id}` };
    return { label: "Mariage", href: `/mariage/${id}` };
  }
  if (pathname.startsWith("/agent/")) return { label: "Agent", href: "/agent" };
  if (pathname === "/espace/mariages/nouveau" || pathname.startsWith("/espace/mariages/")) {
    return { label: "Mariages", href: "/mariages" };
  }
  if (pathname.startsWith("/espace/")) return { label: "Accueil", href: "/espace" };
  if (pathname === "/compte" || pathname.startsWith("/reglages/")) return { label: "Réglages", href: "/reglages" };
  return { label: "Accueil", href: "/espace" };
}
