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

/** Source unique des plafonds. Mariages illimités sur les offres payantes. */
export const PLAN_LIMITS = {
  gratuit: { weddingsTotal: 1, weddingsPerYear: null, storageGb: 3, users: 1 },
  essentiel: { weddingsTotal: null, weddingsPerYear: null, storageGb: 150, users: 1 },
  pro: { weddingsTotal: null, weddingsPerYear: null, storageGb: 400, users: 2 },
  studio: { weddingsTotal: null, weddingsPerYear: null, storageGb: 1000, users: 5 },
} as const;

export const PLAN_OFFERS = [
  {
    id: "essentiel" as const,
    cents: 2900,
    yearlyCents: 29000,
    weddings: PLAN_LIMITS.essentiel.weddingsPerYear,
    storageGb: PLAN_LIMITS.essentiel.storageGb,
    users: PLAN_LIMITS.essentiel.users,
    label: "Essentiel",
    price: "29 €/mois",
  },
  {
    id: "pro" as const,
    cents: 3900,
    yearlyCents: 39000,
    weddings: PLAN_LIMITS.pro.weddingsPerYear,
    storageGb: PLAN_LIMITS.pro.storageGb,
    users: PLAN_LIMITS.pro.users,
    label: "Pro",
    price: "39 €/mois",
  },
  {
    id: "studio" as const,
    cents: 6900,
    yearlyCents: 69000,
    weddings: PLAN_LIMITS.studio.weddingsPerYear,
    storageGb: PLAN_LIMITS.studio.storageGb,
    users: PLAN_LIMITS.studio.users,
    label: "Studio",
    price: "69 €/mois",
  },
];

export const FREE_PLAN = { id: "gratuit" as const, label: "Gratuit", price: "0 €", weddings: PLAN_LIMITS.gratuit.weddingsTotal };

export function storageQuotaLabel(storageGb: number): string {
  return storageGb === 1000 ? "1 To" : `${storageGb} Go`;
}

export function userQuotaLabel(users: number): string {
  return users === 1 ? "1 utilisateur" : `${users} utilisateurs`;
}

export function planLimitSummary(plan: VendorPlan): string {
  const limits = PLAN_LIMITS[plan];
  return `Mariages illimités, ${storageQuotaLabel(limits.storageGb)}, ${userQuotaLabel(limits.users)}.`;
}

/** Ligne compacte des cartes d'accueil : plafonds, puis les fonctions clés. */
export function planCardHighlights(plan: VendorPlan): string[] {
  const limits = PLAN_LIMITS[plan];
  return [`Galerie privée ${storageQuotaLabel(limits.storageGb)}`, "Devis et factures inclus"];
}

/** Fonctions réellement ouvertes sur l'offre. Les devis et factures ne sont pas plafonnés par formule. */
export function planCardFeatures(plan: VendorPlan): string[] {
  const limits = PLAN_LIMITS[plan];
  const items = [
    "Mariages illimités",
    `Galerie privée ${storageQuotaLabel(limits.storageGb)}`,
    "Devis et factures inclus",
    userQuotaLabel(limits.users),
  ];
  if (planIncludes(plan, "pro")) {
    items.push("Références prouvées", "Relance d'anniversaire", "Briefing vocal", "Sous-titres");
  }
  if (planIncludes(plan, "studio")) items.push("Équipe volante");
  return items;
}

export function galleryQuotaPlan(billing: { plan?: string | null; status?: string | null } | null | undefined): VendorPlan | "gratuit" {
  if (billing?.status === "trialing") return "pro";
  if (billing?.status === "tester") return "studio";
  if (billing?.plan && isVendorPlan(billing.plan)) return billing.plan;
  return "gratuit";
}

/** Plan shown on the account. The trial is Pro, even if an older row still says Essentiel. */
export function displayedVendorPlan(
  billing: { plan?: string | null; status?: string | null; trial_ends_at?: string | null; stripe_subscription_id?: string | null } | null | undefined,
  now = new Date(),
): VendorPlan {
  if (billing?.stripe_subscription_id) return effectiveVendorPlan(billing.plan);
  if (billing?.status === "trialing") {
    const ends = billing.trial_ends_at ? new Date(billing.trial_ends_at).getTime() : Number.POSITIVE_INFINITY;
    if (ends > now.getTime()) return "pro";
  }
  if (billing?.status === "tester") return "studio";
  return effectiveVendorPlan(billing?.plan);
}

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
};

/** Server-side gate. Studio includes Pro, which includes Essentiel. Couples stay free. */
export function hasFeature(account: VendorAccount, featureKey: FeatureKey): boolean {
  const minimum = MINIMUM[featureKey];
  if (minimum === "couple") return account.role === "couple";
  if (account.role === "couple") return false;
  const plan = account.plan && isVendorPlan(account.plan) ? account.plan : "essentiel";
  return planIncludes(plan, minimum);
}

export function featurePlanLabel(featureKey: FeatureKey): "Pro" | "Studio" | null {
  const minimum = MINIMUM[featureKey];
  if (minimum === "pro") return "Pro";
  if (minimum === "studio") return "Studio";
  return null;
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
    title: "Trésorerie de saison",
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
  essentiel: planLimitSummary("essentiel"),
  pro: planLimitSummary("pro"),
  studio: planLimitSummary("studio"),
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
  const label = offer?.label ?? "Essentiel";
  return comped && plan === "studio" ? `${label} (offert)` : label;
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
  return `/inscription?role=vendor&formule=${plan}`;
}

