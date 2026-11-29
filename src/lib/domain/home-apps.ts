import type { VendorCategory } from "@/lib/domain/categories";
import { canSeeBeauty, canSeeDiets, canSeeMusicPlaylist, canSeeSeating, canSeeShots } from "@/lib/domain/trades";

export type HomeAppId =
  | "guests"
  | "seating"
  | "diets"
  | "budget"
  | "planning"
  | "day"
  | "music"
  | "places"
  | "documents"
  | "questions"
  | "shots"
  | "beauty"
  | "messages"
  | "vendors";

export type HomeApp = {
  id: HomeAppId;
  label: string;
  href: string;
  badge: number;
};

const COUPLE_ORDER: HomeAppId[] = [
  "day",
  "guests",
  "seating",
  "diets",
  "budget",
  "planning",
  "music",
  "places",
  "documents",
  "questions",
  "shots",
  "beauty",
  "messages",
  "vendors",
];

const LABEL: Record<HomeAppId, string> = {
  guests: "Invités",
  seating: "Tables",
  diets: "Régimes",
  budget: "Budget",
  planning: "Planning",
  day: "Jour J",
  music: "Musique",
  places: "Lieux",
  documents: "Documents",
  questions: "Questions",
  shots: "Prises",
  beauty: "Beauté",
  messages: "Messages",
  vendors: "Prestataires",
};

export function homeApps(input: {
  role: "couple" | "vendor";
  category: VendorCategory | null;
  weddingId: string;
  badges?: Partial<Record<HomeAppId, number>>;
}): HomeApp[] {
  const base = `/mariage/${input.weddingId}`;
  const order = input.role === "couple" ? COUPLE_ORDER : vendorOrder(input.category);
  return order.map((id) => ({
    id,
    label: LABEL[id],
    href: `${base}${pathFor(id, input.role)}`,
    badge: Math.max(0, input.badges?.[id] ?? 0),
  }));
}

function vendorOrder(category: VendorCategory | null): HomeAppId[] {
  const role = "vendor" as const;
  if (category === "photographer" || category === "videographer") {
    return ["shots", "day", "places", "documents", "messages", "questions"];
  }
  if (category === "dj") return ["music", "day", "places", "documents", "messages"];
  const ids: HomeAppId[] = ["day"];
  if (category === "caterer" || category === "venue" || category === "planner") ids.push("guests");
  if (canSeeSeating(role, category)) ids.push("seating");
  if (canSeeDiets(role, category)) ids.push("diets");
  if (canSeeMusicPlaylist(role, category)) ids.push("music");
  ids.push("places", "documents", "questions");
  if (canSeeShots(role, category)) ids.push("shots");
  if (canSeeBeauty(role, category)) ids.push("beauty");
  ids.push("messages");
  return unique(ids);
}

function pathFor(id: HomeAppId, role: "couple" | "vendor"): string {
  switch (id) {
    case "guests":
      return role === "couple" ? "/rsvp" : "/pratique";
    case "seating":
      return "/tables";
    case "diets":
      return "/regimes";
    case "budget":
      return "/budget";
    case "planning":
      return "/retroplanning";
    case "day":
      return "/jour";
    case "music":
      return "/pratique#musique";
    case "places":
      return "/carte";
    case "documents":
      return "/documents";
    case "questions":
      return "/questions";
    case "shots":
      return "/prises";
    case "beauty":
      return "/beaute";
    case "messages":
      return "/messages";
    case "vendors":
      return "/equipe";
  }
}

export function nextHomeAction(input: {
  weddingId: string;
  role: "couple" | "vendor";
  days: number | null;
  hasPlace: boolean;
  hasTimeline: boolean;
  pendingSign: boolean;
}): { label: string; href: string } | null {
  const base = `/mariage/${input.weddingId}`;
  if (input.pendingSign) return { label: "Signer un document", href: `${base}/documents` };
  if (!input.hasPlace) return { label: "Indiquer le lieu", href: `${base}/carte` };
  if (!input.hasTimeline && (input.role === "couple" || input.days === null || input.days > 0)) {
    return { label: "Poser le déroulé", href: `${base}/jour` };
  }
  if (input.days !== null && input.days <= 1 && input.days >= 0) return { label: "Ouvrir le Jour J", href: `${base}/jour` };
  return null;
}

export function weatherLine(days: number | null, checked: boolean): string | null {
  if (days === null || days < 0 || days > 14) return null;
  if (days === 0) return checked ? "Météo du jour suivie" : "Météo du jour J";
  return checked ? "Météo du jour J suivie" : "Météo du jour J à l'approche";
}

export function appSectionTitle(section: string): string | null {
  const titles: Record<string, string> = {
    jour: "Jour J",
    rsvp: "Invités",
    tables: "Tables",
    regimes: "Régimes",
    budget: "Budget",
    retroplanning: "Planning",
    pratique: "Pratique",
    carte: "Lieux",
    documents: "Documents",
    questions: "Questions",
    prises: "Prises",
    beaute: "Beauté",
    messages: "Messages",
    equipe: "Prestataires",
    devis: "Devis",
    galerie: "Galerie",
    bulles: "Dossier",
    inviter: "Invitation",
    briefing: "Briefing",
    brief: "Brief",
  };
  return titles[section] ?? null;
}

function unique(ids: HomeAppId[]): HomeAppId[] {
  return [...new Set(ids)];
}
