import type { VendorCategory } from "./categories";
import { categoryLabel } from "./categories";
import { isPhotoTrade } from "./agent-preview";
import { canDeliver, pratiqueLabel } from "./trades";

export type VendorHomeIcon =
  | "messages"
  | "quotes"
  | "documents"
  | "day"
  | "gallery"
  | "music"
  | "guests"
  | "flowers"
  | "weddings"
  | "payments"
  | "settings"
  | "groups"
  | "info"
  | "agent"
  | "urssaf"
  | "compta"
  | "marketing"
  | "accounts";

export type VendorHomeLink = {
  href: string;
  label: string;
  detail?: string;
  icon: VendorHomeIcon;
};

const STUDIO_WORDS = new Set(["atelier", "studio", "photo", "photos", "dj", "musique", "fleurs", "floral", "traiteur", "maison", "wedding"]);

function nameTokens(value: string): string[] {
  return value
    .split(/[^\p{L}'’-]+/u)
    .map((part) => part.trim())
    .filter((part) => part.length >= 2);
}

function sameName(left: string, right: string): boolean {
  return left.localeCompare(right, "fr", { sensitivity: "accent" }) === 0;
}

function givenNameFromStudio(surname: string, studio: string): string | null {
  const tokens = nameTokens(studio);
  if (!tokens.some((token) => sameName(token, surname))) {
    const initial = surname.trim().charAt(0);
    const marked = studio.match(new RegExp(`([\\p{L}][\\p{L}'’-]{1,})\\.${initial}\\b`, "iu"));
    return marked?.[1] ?? null;
  }
  const others = tokens.filter((token) => !sameName(token, surname) && !STUDIO_WORDS.has(token.toLocaleLowerCase("fr")));
  return others.length === 1 ? others[0] : null;
}

export function vendorGreetingName(fullName: string | null | undefined, businessName: string | null | undefined): string {
  const full = (fullName ?? "").trim();
  const studio = (businessName ?? "").trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0];
    const last = parts[parts.length - 1];
    const studioTokens = nameTokens(studio);
    if (studioTokens[0] && sameName(studioTokens[0], first) && studioTokens.some((token) => sameName(token, last)) && !sameName(first, last)) {
      return last;
    }
    return first;
  }
  const lone = parts[0] ?? "";
  if (lone && studio) {
    const inferred = givenNameFromStudio(lone, studio);
    if (inferred && !sameName(inferred, lone)) return inferred;
    return studio;
  }
  if (studio) return studio;
  if (lone) return lone;
  return "vous";
}

export function vendorSpaceTitle(category: VendorCategory | null): string {
  if (category === "photographer" || category === "videographer") return "Espace photographe et vidéaste";
  if (category === "dj") return "Espace DJ";
  if (category === "caterer") return "Espace traiteur";
  if (category === "florist") return "Espace fleuriste";
  if (category) return `Espace ${categoryLabel(category).toLowerCase()}`;
  return "Espace prestataire";
}

export function vendorHomeModel(input: {
  category: VendorCategory | null;
  weddingId: string | null;
  upcomingCount: number;
}): { spaceTitle: string; shortcuts: VendorHomeLink[]; rows: VendorHomeLink[] } {
  const wedding = input.weddingId;
  const trade = tradeHome(input.category, wedding);
  const photo = isPhotoTrade(input.category);
  return {
    spaceTitle: vendorSpaceTitle(input.category),
    shortcuts: photo
      ? [
          { href: "/agent", label: "Agent", icon: "agent" },
          { href: "/messages", label: "Messages", icon: "messages" },
          { href: "/galerie", label: "Galerie", icon: "gallery" },
          { href: "/mariages", label: "Devis", icon: "quotes" },
        ]
      : [
          { href: "/agent", label: "Agent", icon: "agent" },
          { href: "/messages", label: "Messages", icon: "messages" },
          { href: trade.href, label: trade.label, icon: trade.icon },
          { href: "/mariages", label: "Devis", icon: "quotes" },
        ],
    rows: [
      {
        href: "/mariages",
        label: "Mes mariages",
        detail:
          input.upcomingCount <= 0
            ? "Aucun mariage à venir"
            : input.upcomingCount === 1
              ? "1 mariage à venir"
              : `${input.upcomingCount} mariages à venir`,
        icon: "weddings",
      },
      { href: "/dossiers", label: "Dossiers", detail: "Mails, contrats, devis et factures", icon: "documents" },
      { href: "/comptabilite", label: "Comptabilité", detail: "Pièces, cotisations et déclaration URSSAF", icon: "compta" },
      { href: "/marketing", label: "Marketing", detail: "Contenus réseaux à valider", icon: "marketing" },
      { href: "/tresorerie", label: "Paiements", detail: "Encaissements et factures", icon: "payments" },
      { href: "/reglages", label: "Administratif", detail: "Compte et préférences", icon: "settings" },
    ],
  };
}

export function vendorWeddingTradeRow(
  category: VendorCategory | null,
  weddingId: string,
): VendorHomeLink | null {
  const base = `/mariage/${weddingId}`;
  if (canDeliver("vendor", category)) {
    return { href: `${base}/galerie`, label: "Galerie", detail: "Publier le travail terminé aux mariés", icon: "gallery" };
  }
  if (category === "dj") {
    return { href: `${base}/pratique`, label: "Musique", detail: "Première danse et playlist", icon: "music" };
  }
  if (category === "caterer") {
    return { href: `${base}/pratique`, label: "Invités", detail: "Tables et régimes", icon: "guests" };
  }
  if (category === "florist") {
    return { href: `${base}/pratique`, label: "Compositions", detail: "Bouquet et fleurs du lieu", icon: "flowers" };
  }
  const sheet = pratiqueLabel("vendor", category);
  if (!sheet) return null;
  return { href: `${base}/pratique`, label: sheet, detail: "Fiche métier", icon: "info" };
}

function tradeHome(category: VendorCategory | null, weddingId: string | null): VendorHomeLink {
  const pratique = weddingId ? `/mariage/${weddingId}/pratique` : "/mariages";
  if (canDeliver("vendor", category)) {
    return { href: "/galerie", label: "Galerie", icon: "gallery" };
  }
  if (category === "dj") {
    return { href: "/musique", label: "Musique", icon: "music" };
  }
  if (category === "caterer") {
    return { href: pratique, label: "Invités", icon: "guests" };
  }
  if (category === "florist") {
    return { href: pratique, label: "Fleurs", icon: "flowers" };
  }
  return { href: "/coffre-fort", label: "Documents", icon: "documents" };
}
