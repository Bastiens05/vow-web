import { isVendorCategory } from "@/lib/domain/categories";

/** Guide progress lives in this cookie. No database column stores it. */
export const GUIDE_COOKIE = "vow-guide";

export const GUIDE_STEPS = [
  { id: "metier", title: "Quel est votre métier ?" },
  { id: "activite", title: "Comment s'appelle votre activité ?" },
  { id: "photos", title: "Montrez votre travail" },
  { id: "tarif", title: "À partir de quel tarif ?" },
  { id: "contact", title: "Comment les couples peuvent-ils vous joindre ?" },
] as const;

export type GuideStepId = (typeof GUIDE_STEPS)[number]["id"];
export type GuideScreen = GuideStepId | "apercu";

const STEP_IDS = new Set<string>(GUIDE_STEPS.map((step) => step.id));

export type ProfileFacts = {
  category: string;
  businessName: string;
  city: string;
  zone: string;
  logoPath: string | null;
  photoCount: number;
  startingPriceCents: number | null;
  contactEmail: string;
  contactPhone: string;
  website: string;
  instagram: string;
  description: string;
  published: boolean;
  createdAt: string | null;
};

export type ProfileSectionId = "identite" | "zone" | "photos" | "tarifs" | "contact" | "avancees";

export type ProfileCheck = {
  id: string;
  section: ProfileSectionId;
  done: boolean;
  href: string;
  action: string;
  button: string;
};

const MONTH = 1000 * 60 * 60 * 24 * 30;

export function isGuideStep(value: string | null | undefined): value is GuideStepId {
  return Boolean(value && STEP_IDS.has(value));
}

export function isGuideScreen(value: string | null | undefined): value is GuideScreen {
  return value === "apercu" || isGuideStep(value);
}

export function guideStepNumber(screen: GuideScreen): number {
  if (screen === "apercu") return GUIDE_STEPS.length;
  return GUIDE_STEPS.findIndex((step) => step.id === screen) + 1;
}

export function profileChecks(facts: ProfileFacts): ProfileCheck[] {
  const named = facts.businessName.trim().length >= 2;
  const city = facts.city.trim().length >= 2;
  return [
    {
      id: "metier",
      section: "identite",
      done: isVendorCategory(facts.category),
      href: "/bienvenue?etape=metier",
      action: "Choisissez votre métier",
      button: "Choisir le métier",
    },
    {
      id: "nom",
      section: named ? "zone" : "identite",
      done: named && city,
      href: "/bienvenue?etape=activite",
      action: named ? "Indiquez votre ville" : "Indiquez votre nom et votre ville",
      button: "Compléter",
    },
    {
      id: "logo",
      section: "photos",
      done: Boolean(facts.logoPath),
      href: "/bienvenue?etape=photos",
      action: "Ajoutez votre logo",
      button: "Ajouter le logo",
    },
    {
      id: "photos",
      section: "photos",
      done: facts.photoCount > 0,
      href: "/bienvenue?etape=photos",
      action: "Ajoutez une photo de réalisation",
      button: "Ajouter une photo",
    },
    {
      id: "tarif",
      section: "tarifs",
      done: facts.startingPriceCents !== null,
      href: "/bienvenue?etape=tarif",
      action: "Indiquez un tarif de départ",
      button: "Indiquer le tarif",
    },
    {
      id: "lien",
      section: "contact",
      done: Boolean(facts.website.trim() || facts.instagram.trim()),
      href: "/bienvenue?etape=contact",
      action: "Ajoutez votre site ou Instagram",
      button: "Ajouter un lien",
    },
    {
      id: "contact",
      section: "contact",
      done: Boolean(facts.contactPhone.trim() || facts.contactEmail.trim()),
      href: "/bienvenue?etape=contact",
      action: "Ajoutez un téléphone ou un e-mail",
      button: "Ajouter un contact",
    },
  ];
}

export function profileScore(facts: ProfileFacts): { percent: number; next: ProfileCheck | null; checks: ProfileCheck[] } {
  const checks = profileChecks(facts);
  const done = checks.filter((check) => check.done).length;
  const percent = Math.round((done / checks.length) * 100);
  return { percent, next: checks.find((check) => !check.done) ?? null, checks };
}

export function sectionComplete(facts: ProfileFacts): Record<ProfileSectionId, boolean> {
  return {
    identite: isVendorCategory(facts.category) && facts.businessName.trim().length >= 2,
    zone: facts.city.trim().length >= 2,
    photos: Boolean(facts.logoPath) || facts.photoCount > 0,
    tarifs: facts.startingPriceCents !== null,
    contact: Boolean(facts.contactPhone.trim() || facts.contactEmail.trim() || facts.website.trim() || facts.instagram.trim()),
    avancees: facts.published || facts.description.trim().length >= 40,
  };
}

function untouched(facts: ProfileFacts): boolean {
  return !facts.logoPath && facts.startingPriceCents === null && facts.photoCount === 0 && !facts.description.trim() && !facts.zone.trim();
}

/** Signup is finished once the trade and the business name are saved. */
export function signupFinished(facts: ProfileFacts | null): boolean {
  return Boolean(facts && isVendorCategory(facts.category) && facts.businessName.trim().length >= 2);
}

/** Only an unfinished signup opens the guide. A completed registration goes to the weddings. */
export function guideShouldOpen(input: { cookie: string | null; facts: ProfileFacts | null; now: number }): boolean {
  if (input.cookie === "done") return false;
  if (signupFinished(input.facts)) return false;
  if (!input.facts) return true;
  if (isGuideStep(input.cookie) || input.cookie === "apercu") return true;
  if (!untouched(input.facts)) return false;
  const created = input.facts.createdAt ? Date.parse(input.facts.createdAt) : NaN;
  if (!Number.isFinite(created)) return true;
  return input.now - created >= 0 && input.now - created < MONTH;
}

export function initialGuideStep(cookie: string | null, requested: string | null, facts: ProfileFacts | null): GuideScreen {
  if (isGuideScreen(requested)) return requested;
  if (isGuideScreen(cookie)) return cookie;
  if (!facts) return "metier";
  const next = profileScore(facts).next;
  if (!next) return "apercu";
  if (next.id === "metier") return "metier";
  if (next.id === "nom") return "activite";
  if (next.id === "logo" || next.id === "photos") return "photos";
  if (next.id === "tarif") return "tarif";
  return "contact";
}

export function factsFromVendor(
  vendor: {
    category: string;
    business_name: string;
    city: string;
    zone: string;
    logo_path: string | null;
    starting_price_cents: number | null;
    contact_email: string;
    contact_phone: string;
    website: string;
    instagram: string;
    description: string;
    published: boolean;
    created_at: string;
  } | null,
  photoCount: number,
): ProfileFacts | null {
  if (!vendor) return null;
  return {
    category: vendor.category,
    businessName: vendor.business_name,
    city: vendor.city,
    zone: vendor.zone,
    logoPath: vendor.logo_path,
    photoCount,
    startingPriceCents: vendor.starting_price_cents,
    contactEmail: vendor.contact_email,
    contactPhone: vendor.contact_phone,
    website: vendor.website,
    instagram: vendor.instagram,
    description: vendor.description,
    published: vendor.published,
    createdAt: vendor.created_at,
  };
}
