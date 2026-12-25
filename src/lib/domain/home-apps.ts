import type { VendorCategory } from "@/lib/domain/categories";
import { compareWeddingTimes, weddingDayMinutes } from "@/lib/domain/day";
import { formatSlotTime } from "@/lib/domain/format";
import { formatBudgetEuros } from "@/lib/domain/money";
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
  detail: string | null;
  attention: string | null;
};

export type HomeCounts = {
  guests: number;
  tables: number;
  diets: number;
  budgetCents: number;
  tasks: number;
  steps: number;
  songs: number;
  places: number;
  documents: number;
  questions: number;
  shots: number;
  beauty: number;
  unread: number;
  vendors: number;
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
  "messages",
  "questions",
  "shots",
  "beauty",
  "vendors",
];

const LABEL: Record<HomeAppId, string> = {
  guests: "Invités",
  seating: "Tables",
  diets: "Régimes",
  budget: "Budget",
  planning: "Planning",
  day: "Déroulé",
  music: "Musique",
  places: "Lieux",
  documents: "Documents",
  questions: "Questions",
  shots: "Prises",
  beauty: "Beauté",
  messages: "Messages",
  vendors: "Prestataires",
};

export function couplePrimaryEntries(weddingId: string, apps: readonly HomeApp[]): { label: string; href: string; badge: number }[] {
  const badge = (id: HomeAppId) => apps.find((app) => app.id === id)?.badge ?? 0;
  return [
    { label: "Jour J", href: `/mariage/${weddingId}/jour-j`, badge: 0 },
    { label: "Prestataires et messages", href: `/mariage/${weddingId}/equipe`, badge: badge("messages") },
    { label: "Documents", href: `/mariage/${weddingId}/documents`, badge: badge("documents") },
  ];
}

export function homeApps(input: {
  role: "couple" | "vendor";
  category: VendorCategory | null;
  weddingId: string;
  badges?: Partial<Record<HomeAppId, number>>;
  details?: Partial<Record<HomeAppId, string | null>>;
  attention?: Partial<Record<HomeAppId, string>>;
}): HomeApp[] {
  const base = `/mariage/${input.weddingId}`;
  const order = input.role === "couple" ? COUPLE_ORDER : vendorOrder(input.category);
  return order.map((id) => {
    const detail = input.details?.[id] || null;
    return {
      id,
      label: LABEL[id],
      href: `${base}${pathFor(id, input.role)}`,
      badge: Math.max(0, input.badges?.[id] ?? 0),
      detail,
      attention: detail ? null : (input.attention?.[id] ?? null),
    };
  });
}

export function countPhrase(count: number, singular: string, plural: string): string | null {
  if (!Number.isInteger(count) || count < 1) return null;
  return `${count} ${count > 1 ? plural : singular}`;
}

/** Short tile subtitle. A real count only: an empty list stays blank. */
export function homeDetails(counts: HomeCounts): Partial<Record<HomeAppId, string>> {
  const details: Partial<Record<HomeAppId, string>> = {};
  const set = (id: HomeAppId, value: string | null) => {
    if (value) details[id] = value;
  };
  set("guests", countPhrase(counts.guests, "invité", "invités"));
  set("seating", countPhrase(counts.tables, "table", "tables"));
  set("diets", countPhrase(counts.diets, "régime", "régimes"));
  set("budget", counts.budgetCents > 0 ? formatBudgetEuros(counts.budgetCents) : null);
  set("planning", countPhrase(counts.tasks, "tâche", "tâches"));
  set("day", countPhrase(counts.steps, "étape", "étapes"));
  set("music", countPhrase(counts.songs, "morceau", "morceaux"));
  set("places", countPhrase(counts.places, "lieu", "lieux"));
  set("documents", countPhrase(counts.documents, "document", "documents"));
  set("questions", countPhrase(counts.questions, "question", "questions"));
  set("shots", countPhrase(counts.shots, "prise", "prises"));
  set("beauty", countPhrase(counts.beauty, "soin", "soins"));
  set("messages", countPhrase(counts.unread, "non lu", "non lus"));
  set("vendors", countPhrase(counts.vendors, "prestataire", "prestataires"));
  return details;
}

/** Short mark for an empty tile: a number, or the missing fact. */
export function homeAttention(counts: HomeCounts): Partial<Record<HomeAppId, string>> {
  const labels: Partial<Record<HomeAppId, string>> = {};
  if (counts.budgetCents <= 0) labels.budget = "0";
  if (counts.questions < 1) labels.questions = "0";
  if (counts.songs < 1) labels.music = "0";
  if (counts.beauty < 1) labels.beauty = "0";
  if (counts.places < 1) labels.places = "Lieu";
  return labels;
}

function vendorOrder(category: VendorCategory | null): HomeAppId[] {
  const role = "vendor" as const;
  if (category === "photographer" || category === "videographer") {
    return ["shots", "day", "messages", "places", "documents", "questions"];
  }
  if (category === "dj") return ["music", "day", "messages", "places", "documents"];
  const ids: HomeAppId[] = ["day"];
  if (category === "caterer" || category === "venue" || category === "planner") ids.push("guests");
  if (canSeeSeating(role, category)) ids.push("seating");
  if (canSeeDiets(role, category)) ids.push("diets");
  if (canSeeMusicPlaylist(role, category)) ids.push("music");
  ids.push("messages", "places", "documents", "questions");
  if (canSeeShots(role, category)) ids.push("shots");
  if (canSeeBeauty(role, category)) ids.push("beauty");
  return unique(ids);
}

function pathFor(id: HomeAppId, _role: "couple" | "vendor"): string {
  switch (id) {
    case "guests":
      return "/invites";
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
      return "/musique";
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

export type CommonAction =
  | "voir le prochain moment"
  | "cocher une prise"
  | "ajouter un invité"
  | "ouvrir un document"
  | "répondre à un message"
  | "placer un invité";

/** Touches from the home screen. Seeing the next moment is already on the widget. */
export const ACTION_TOUCHES: Record<CommonAction, number> = {
  "voir le prochain moment": 0,
  "cocher une prise": 1,
  "ajouter un invité": 1,
  "ouvrir un document": 1,
  "répondre à un message": 2,
  "placer un invité": 2,
};

export type NextMoment = { title: string; time: string; kind: "preparation" | "day" };

export function nextMoment(
  slots: readonly { title: string; startsAt: string }[],
  nowMinutes: number,
  context?: {
    daysUntil?: number | null;
    weddingDate?: string | null;
    preparation?: { title: string; dueOn: string; late?: boolean } | null;
  },
): NextMoment | null {
  const before = typeof context?.daysUntil === "number" && context.daysUntil > 0;
  if (before && context?.preparation?.title && context.preparation.dueOn) {
    const day = shortFrenchDay(context.preparation.dueOn);
    return {
      kind: "preparation",
      title: context.preparation.title,
      time: context.preparation.late ? `en retard · ${day}` : day,
    };
  }
  if (slots.length === 0) return null;
  const ordered = [...slots].sort((a, b) => compareWeddingTimes(a.startsAt, b.startsAt));
  if (before) {
    const first = ordered[0];
    if (!first) return null;
    const clock = formatSlotTime(first.startsAt).replace(":", "h");
    const date = context?.weddingDate ? shortFrenchDay(context.weddingDate) : "";
    return { kind: "day", title: first.title, time: date ? `${date} · ${clock}` : clock };
  }
  const upcoming = ordered.find((slot) => weddingDayMinutes(slot.startsAt) >= nowMinutes);
  const chosen = upcoming ?? ordered[ordered.length - 1];
  if (!chosen) return null;
  return { kind: "day", title: chosen.title, time: formatSlotTime(chosen.startsAt).replace(":", "h") };
}

function shortFrenchDay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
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
  if (input.days !== null && input.days <= 1 && input.days >= 0) return { label: "Ouvrir le Jour J", href: `${base}/jour-j` };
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
    musique: "Musique",
    invites: "Invités",
    carte: "Lieux",
    documents: "Documents",
    questions: "Questions",
    prises: "Prises",
    beaute: "Beauté",
    messages: "Messages",
    equipe: "Prestataires",
    devis: "Devis",
    deroulement: "Déroulé",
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
