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
        href: "/agent/comptes",
        label: "Comptes confiés",
        detail: "Mail, banque, tickets et URSSAF, sans mot de passe stocké",
        icon: "accounts",
      },
      {
        href: "/mariages",
        label: "Prochains mariages",
        detail:
          input.upcomingCount <= 0
            ? "Aucun mariage à venir"
            : input.upcomingCount === 1
              ? "1 mariage à venir"
              : `${input.upcomingCount} mariages à venir`,
        icon: "weddings",
      },
      { href: "/dossiers", label: "Dossiers", detail: "Mails, contrats, devis et factures", icon: "documents" },
      { href: "/urssaf", label: "URSSAF", detail: "Cotisations et déclaration à préparer", icon: "urssaf" },
      { href: "/comptabilite", label: "Comptabilité", detail: "Pièces prêtes et pièces manquantes", icon: "compta" },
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
    return { href: pratique, label: "Musique", icon: "music" };
  }
  if (category === "caterer") {
    return { href: pratique, label: "Invités", icon: "guests" };
  }
  if (category === "florist") {
    return { href: pratique, label: "Fleurs", icon: "flowers" };
  }
  return { href: "/coffre-fort", label: "Documents", icon: "documents" };
}
