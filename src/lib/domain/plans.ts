export type VendorPlan = "essentiel" | "pro" | "studio";

export const VENDOR_PLANS: readonly VendorPlan[] = ["essentiel", "pro", "studio"];

const RANK: Record<VendorPlan, number> = { essentiel: 0, pro: 1, studio: 2 };

export type FeatureKey =
  | "core"
  | "guest_live"
  | "speech_subtitles"
  | "cashflow"
  | "tech_sheet"
  | "crew"
  | "delivery"
  | "admin_docs"
  | "references"
  | "anniversary"
  | "vocal_briefing";

const MINIMUM: Record<FeatureKey, VendorPlan | "couple"> = {
  core: "essentiel",
  guest_live: "couple",
  speech_subtitles: "pro",
  cashflow: "essentiel",
  tech_sheet: "essentiel",
  crew: "studio",
  delivery: "essentiel",
  admin_docs: "essentiel",
  references: "pro",
  anniversary: "pro",
  vocal_briefing: "pro",
};

export const PLAN_OFFERS = [
  { id: "pro" as const, cents: 1900, annualCents: 19000, label: "Pro", price: "19 €/mois", annualPrice: "190 €/an" },
  { id: "studio" as const, cents: 3900, annualCents: null, label: "Équipe", price: "39 €/mois", annualPrice: null },
];

export const FREE_OFFER = {
  id: "gratuit" as const,
  label: "Gratuit",
  price: "0 €",
  summary: "Un mariage actif. Les autres restent consultables, rien n'est supprimé.",
};

export const FOUNDER_OFFER = {
  label: "Fondateur",
  cents: 900,
  price: "9 €/mois",
  months: 12,
  seats: 30,
  lookup: "vow_fondateur",
  text: "9 €/mois pendant 12 mois, pour les 30 premiers prestataires.",
};

export const PUBLIC_PLAN = PLAN_OFFERS[0];

export function isVendorPlan(value: string): value is VendorPlan {
  return (VENDOR_PLANS as readonly string[]).includes(value);
}

export function planIncludes(plan: VendorPlan, required: VendorPlan): boolean {
  return RANK[plan] >= RANK[required];
}

export type VendorAccount = {
  role: "vendor" | "couple";
  plan?: VendorPlan | null;
  /** Essai Pro ou accès offert : au moins les fonctions Pro. */
  elevated?: boolean;
};

/** Server-side gate. Équipe comprend Pro, qui comprend Gratuit. Les couples restent gratuits. */
export function hasFeature(account: VendorAccount, featureKey: FeatureKey): boolean {
  const minimum = MINIMUM[featureKey];
  if (minimum === "couple") return account.role === "couple";
  if (account.role === "couple") return false;
  let plan = account.plan && isVendorPlan(account.plan) ? account.plan : "essentiel";
  if (account.elevated && RANK[plan] < RANK.pro) plan = "pro";
  return planIncludes(plan, minimum);
}

export function featurePlanLabel(featureKey: FeatureKey): "Pro" | "Équipe" | null {
  const minimum = MINIMUM[featureKey];
  if (minimum === "pro") return "Pro";
  if (minimum === "studio") return "Équipe";
  return null;
}

export function vendorFeaturePlan(plan: string | null | undefined, elevated: boolean): VendorPlan {
  const stored = effectiveVendorPlan(plan);
  if (elevated && RANK[stored] < RANK.pro) return "pro";
  return stored;
}

export function coupleIsFree(): true {
  return true;
}

const FLAGS: Partial<Record<FeatureKey, string | undefined>> = {
  cashflow: process.env.FEATURE_CASHFLOW,
  tech_sheet: process.env.FEATURE_TECH_SHEET,
  crew: process.env.FEATURE_CREW,
  delivery: process.env.FEATURE_DELIVERY,
  admin_docs: process.env.FEATURE_ADMIN_DOCS,
  references: process.env.FEATURE_REFERENCES,
  anniversary: process.env.FEATURE_ANNIVERSARY,
  vocal_briefing: process.env.FEATURE_VOCAL_BRIEFING,
  speech_subtitles: process.env.FEATURE_SUBTITLES,
};

export function featureEnabled(featureKey: FeatureKey): boolean {
  if (featureKey === "core" || featureKey === "guest_live") return true;
  return FLAGS[featureKey] === "true";
}

/** Copy shared by /abonnement and the public pricing section. */
export const FEATURE_SUMMARIES: Record<Exclude<FeatureKey, "core" | "guest_live">, { title: string; text: string }> = {
  tech_sheet: {
    title: "Fiche technique croisée",
    text: "Accès, puissance, stationnement. Le lieu et les prestataires lisent la même fiche.",
  },
  delivery: {
    title: "Livraison sous contrôle",
    text: "Les livraisons sont suivies, sans annonce automatique de retard.",
  },
  admin_docs: {
    title: "Dossier administratif",
    text: "Le dossier pro reste privé, partagé seulement si vous l'ouvrez.",
  },
  cashflow: {
    title: "Paiements",
    text: "Encaissements et charges de la saison, au même endroit.",
  },
  references: {
    title: "Références prouvées",
    text: "Des références publiées seulement après confirmation du couple.",
  },
  anniversary: {
    title: "Relance d'anniversaire",
    text: "Un rappel discret, le moment venu, si vous l'avez relu.",
  },
  vocal_briefing: {
    title: "Briefing vocal",
    text: "Le briefing du jour, au départ, jamais en lecture automatique.",
  },
  speech_subtitles: {
    title: "Sous-titres",
    text: "Les prises de parole sont sous-titrées pour l'équipe qui en a besoin.",
  },
  crew: {
    title: "Équipe volante",
    text: "Les renforts du jour sont visibles, sans mélange avec vos clients.",
  },
};

export const PLAN_SUMMARIES: Record<VendorPlan, string> = {
  essentiel: "Un mariage actif, le déroulé et les outils du jour.",
  pro: "Mariages sans plafond, suivi des couples, références et briefing.",
  studio: "Comprend Pro, plus l'équipe.",
};

export type PlanFeatureSummary = { key: Exclude<FeatureKey, "core" | "guest_live">; title: string; text: string };

export function featuresIncludedIn(plan: VendorPlan): PlanFeatureSummary[] {
  return (Object.keys(FEATURE_SUMMARIES) as PlanFeatureSummary["key"][]).filter((key) =>
    planIncludes(plan, MINIMUM[key] as VendorPlan),
  ).map((key) => ({ key, ...FEATURE_SUMMARIES[key] }));
}

export function featuresIntroducedIn(plan: VendorPlan): PlanFeatureSummary[] {
  return (Object.keys(FEATURE_SUMMARIES) as PlanFeatureSummary["key"][]).filter((key) => MINIMUM[key] === plan).map((key) => ({
    key,
    ...FEATURE_SUMMARIES[key],
  }));
}

export function planLabel(plan: VendorPlan, comped = false): string {
  const offer = PLAN_OFFERS.find((item) => item.id === plan);
  const label = offer?.label ?? "Gratuit";
  return comped ? `${label} (offert)` : label;
}

export function effectiveVendorPlan(plan: string | null | undefined): VendorPlan {
  return plan && isVendorPlan(plan) ? plan : "essentiel";
}

export function testerOfferLabel(freeUntil: string | null, discountPercent: number | null, grantType: "tester" | "lifetime" = "tester"): string {
  if (grantType === "lifetime") return "Offert à vie";
  const date = new Date(freeUntil ?? "").toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  return `Offre testeur : gratuit jusqu'au ${date}, puis -${discountPercent ?? 0} % à vie`;
}

/** Monthly price after a percent off, rounded down to the cent. */
export function discountedMonthlyCents(cents: number, percent: number): number {
  if (percent <= 0) return cents;
  if (percent >= 100) return 0;
  return Math.floor((cents * (100 - percent)) / 100);
}

export function formatMonthlyEuros(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  if (rest === 0) return `${euros} €/mois`;
  return `${euros},${String(rest).padStart(2, "0")} €/mois`;
}

export function testerInviteHref(email: string, token: string): string {
  const params = new URLSearchParams({ role: "vendor", email, invite: token });
  return `/inscription?${params.toString()}`;
}

export function vendorSignupHref(plan: VendorPlan): string {
  return `/inscription?role=vendor&plan=${plan}`;
}

