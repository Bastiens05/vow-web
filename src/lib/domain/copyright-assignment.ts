export const ASSIGNMENT_USAGES = ["private", "social", "commercial", "custom"] as const;
export type AssignmentUsage = (typeof ASSIGNMENT_USAGES)[number];

export const ASSIGNMENT_SUPPORTS = [
  "fichiers numériques",
  "impressions personnelles",
  "albums personnels",
  "projection privée",
  "messagerie privée",
  "site internet",
  "réseaux sociaux",
  "brochure ou affiche",
  "vidéo ou autre support",
] as const;

export type AssignmentSupport = (typeof ASSIGNMENT_SUPPORTS)[number];

export type CopyrightAssignment = {
  usage: AssignmentUsage;
  authorName: string;
  companyName: string;
  authorConfirmed: boolean;
  secondPhotographer: boolean;
  secondPhotographerNames: string;
  secondPhotographerWrittenOk: boolean;
  beneficiary: string;
  worksMode: "all_delivered" | "selection";
  galleryRef: string;
  fileNumbers: string;
  rawExcluded: boolean;
  reproduction: boolean;
  representation: boolean;
  supports: string[];
  destination: string;
  exclusive: boolean;
  exclusiveConfirmed: boolean;
  durationKind: "legal" | "years" | "months" | "fixed";
  durationValue: number;
  durationStart: "delivery" | "date";
  durationFrom: string;
  durationTo: string;
  territory: "france" | "world" | "custom";
  territoryDetail: string;
  paidAds: boolean;
  paidAdsLimit: string;
  thirdPartyTransfer: boolean;
  thirdPartyLimit: string;
  priceMode: "included" | "separate";
  amountCents: number;
  effect: "delivery" | "delivery_and_paid";
  creditName: string;
  technicalAdaptations: string;
  imageRightsOk: boolean;
  vatExempt: boolean;
  vatNumber: string;
  vatRate: 10 | 20;
  cessionConfirmed: boolean;
  foreignClient: boolean;
};

export const USAGE_LABELS: Record<AssignmentUsage, string> = {
  private: "Usage privé et familial",
  social: "Réseaux sociaux du couple",
  commercial: "Usage commercial",
  custom: "Personnalisé",
};

export function isAssignmentUsage(value: string): value is AssignmentUsage {
  return (ASSIGNMENT_USAGES as readonly string[]).includes(value);
}

export function defaultAssignment(input: {
  usage?: AssignmentUsage;
  authorName: string;
  companyName: string;
  beneficiary: string;
  vatExempt: boolean;
  vatNumber?: string;
}): CopyrightAssignment {
  const usage = input.usage ?? "private";
  const social = usage === "social";
  const commercial = usage === "commercial";
  return {
    usage,
    authorName: input.authorName,
    companyName: input.companyName,
    authorConfirmed: false,
    secondPhotographer: false,
    secondPhotographerNames: "",
    secondPhotographerWrittenOk: false,
    beneficiary: input.beneficiary,
    worksMode: "all_delivered",
    galleryRef: "",
    fileNumbers: "",
    rawExcluded: true,
    reproduction: true,
    representation: true,
    supports: commercial
      ? ["site internet", "réseaux sociaux", "brochure ou affiche"]
      : social
        ? ["fichiers numériques", "réseaux sociaux"]
        : ["fichiers numériques", "impressions personnelles", "albums personnels", "projection privée", "messagerie privée"],
    destination: commercial
      ? "Promotion commerciale du bénéficiaire lui-même, sans publicité payante ni transfert à des tiers."
      : social
        ? "Annonce et partage personnel du mariage sur les comptes personnels des mariés, sans rémunération ni partenariat commercial."
        : "Usage exclusivement personnel, privé et familial. Aucune publication publique et aucune utilisation commerciale.",
    exclusive: false,
    exclusiveConfirmed: false,
    durationKind: usage === "private" ? "legal" : "years",
    durationValue: social ? 10 : commercial ? 2 : 0,
    durationStart: "delivery",
    durationFrom: "",
    durationTo: "",
    territory: social || usage === "private" ? "world" : "france",
    territoryDetail: "",
    paidAds: false,
    paidAdsLimit: "",
    thirdPartyTransfer: false,
    thirdPartyLimit: "",
    priceMode: usage === "private" ? "included" : "separate",
    amountCents: usage === "private" ? 0 : social ? 15000 : commercial ? 30000 : 0,
    effect: usage === "private" ? "delivery" : "delivery_and_paid",
    creditName: input.authorName,
    technicalAdaptations: social ? "Réduction de définition et redimensionnement pour les formats d'affichage des réseaux sociaux." : "",
    imageRightsOk: false,
    vatExempt: input.vatExempt,
    vatNumber: input.vatNumber ?? "",
    vatRate: 10,
    cessionConfirmed: false,
    foreignClient: false,
  };
}

export function assignmentVatRate(assignment: CopyrightAssignment): 0 | 10 | 20 {
  if (assignment.vatExempt) return 0;
  if (assignment.priceMode === "included" || assignment.amountCents <= 0) return 0;
  if (assignment.cessionConfirmed && assignment.vatRate === 10) return 10;
  return 20;
}

export function assignmentVatCents(assignment: CopyrightAssignment): number {
  const rate = assignmentVatRate(assignment);
  if (rate === 0) return 0;
  return Math.round(assignment.amountCents * (rate / 100));
}

export function assignmentBillableHtCents(assignment: CopyrightAssignment): number {
  return assignment.priceMode === "separate" ? Math.max(0, assignment.amountCents) : 0;
}

export function assignmentBillableTtcCents(assignment: CopyrightAssignment): number {
  return assignmentBillableHtCents(assignment) + assignmentVatCents(assignment);
}

export function assignmentVatMention(assignment: CopyrightAssignment): string {
  if (assignment.priceMode === "included" || assignment.amountCents <= 0) {
    return assignment.vatExempt
      ? "Incluse dans le prix du reportage. TVA non applicable, article L.233-3 du CIBS."
      : "Ligne descriptive incluse dans le prix du reportage, sans TVA propre.";
  }
  if (assignment.vatExempt) return "TVA non applicable, article L.233-3 du CIBS";
  return `TVA ${assignmentVatRate(assignment)} %`;
}

export function durationLabel(assignment: CopyrightAssignment): string {
  if (assignment.durationKind === "legal") return "durée légale de protection des droits patrimoniaux";
  if (assignment.durationKind === "fixed") {
    return `du ${assignment.durationFrom || "[date de début]"} au ${assignment.durationTo || "[date de fin]"}`;
  }
  const unit = assignment.durationKind === "months" ? "mois" : "ans";
  const start = assignment.durationStart === "delivery" ? "à compter de la livraison des photographies" : `à compter du ${assignment.durationFrom || "[date]"}`;
  return `${assignment.durationValue} ${unit} ${start}`;
}

export function territoryLabel(assignment: CopyrightAssignment): string {
  if (assignment.territory === "world") return "monde entier";
  if (assignment.territory === "france") return "France";
  return assignment.territoryDetail.trim() || "[pays à préciser]";
}

export function moralRightsClause(assignment: CopyrightAssignment): string {
  const credit = assignment.creditName.trim() || assignment.authorName.trim() || "[nom du photographe]";
  const adaptations = assignment.technicalAdaptations.trim()
    ? ` à l'exception des seules adaptations techniques suivantes : ${assignment.technicalAdaptations.trim()}`
    : "";
  return [
    `Le photographe conserve l'intégralité de son droit moral (article L. 121-1 du Code de la propriété intellectuelle). Pour toute diffusion publique autorisée, le bénéficiaire indique le crédit « © ${credit} ». Il ne modifie pas les photographies, notamment par recadrage important, filtre dénaturant, ajout de texte ou traitement par intelligence artificielle${adaptations}, sans accord écrit du photographe.`,
    `Les droits prennent effet ${assignment.effect === "delivery_and_paid" ? "à la livraison des photographies et après paiement intégral de cette cession" : "à la livraison des photographies"}. Tout droit non mentionné reste au photographe, qui peut continuer à exploiter ses photographies dans le respect du droit à l'image des personnes photographiées. Aucun autre transfert ni aucune sous-licence ne sont autorisés, sauf le recours à un prestataire technique, comme un imprimeur, agissant uniquement pour réaliser l'usage autorisé au profit du bénéficiaire. Toute extension des droits nécessite un accord écrit préalable.`,
  ].join(" ");
}

export function assignmentClause(assignment: CopyrightAssignment, weddingLabel: string): string {
  const works =
    assignment.worksMode === "selection"
      ? `les photographies ${assignment.fileNumbers || "[numéros de fichiers]"}`
      : "les photographies retouchées livrées";
  const raw = assignment.rawExcluded ? " Les fichiers bruts sont exclus." : "";
  const price =
    assignment.priceMode === "included"
      ? "Prix : incluse dans le prix du reportage, sans supplément."
      : assignment.vatExempt
        ? `Prix : ${(assignment.amountCents / 100).toLocaleString("fr-FR")} €. TVA non applicable, article L.233-3 du CIBS.`
        : `Prix : ${(assignment.amountCents / 100).toLocaleString("fr-FR")} € HT — TVA ${assignmentVatRate(assignment)} % : ${(assignmentVatCents(assignment) / 100).toLocaleString("fr-FR")} € — Total : ${(assignmentBillableTtcCents(assignment) / 100).toLocaleString("fr-FR")} € TTC.`;
  return [
    `Cession de droits d'auteur — ${USAGE_LABELS[assignment.usage]}`,
    `${assignment.authorName}, auteur, cède à titre ${assignment.exclusive ? "exclusif" : "non exclusif"} à ${assignment.beneficiary}, pour ${works} de ${weddingLabel}${assignment.galleryRef ? ` (${assignment.galleryRef})` : ""}, les droits suivants :`,
    assignment.reproduction ? `- Reproduction : ${assignment.supports.join(", ") || "[supports]"}.` : "",
    assignment.representation ? `- Représentation : ${assignment.supports.join(", ") || "[supports]"}.` : "",
    `Destination : ${assignment.destination}`,
    `Durée : ${durationLabel(assignment)}. Territoire : ${territoryLabel(assignment)}.${raw}`,
    price,
    assignment.usage === "commercial" || assignment.usage === "social"
      ? "Si une personne est reconnaissable, sa publication nécessite l'autorisation correspondante au titre du droit à l'image."
      : "",
    moralRightsClause(assignment),
  ]
    .filter(Boolean)
    .join("\n");
}

export function assignmentInvoiceLine(assignment: CopyrightAssignment, weddingDate: string, quoteLabel: string): string {
  const usage = USAGE_LABELS[assignment.usage].toLowerCase();
  if (assignment.priceMode === "included") {
    return `Cession de droits d'auteur — ${usage}, mariage du ${weddingDate}, selon devis signé n° ${quoteLabel} — incluse dans le prix du reportage.`;
  }
  if (assignment.vatExempt) {
    return `Cession de droits d'auteur — ${usage}, mariage du ${weddingDate}, selon devis signé n° ${quoteLabel} — 1 × ${(assignment.amountCents / 100).toLocaleString("fr-FR")} €. TVA non applicable, article L.233-3 du CIBS.`;
  }
  return `Cession de droits d'auteur — ${usage}, mariage du ${weddingDate}, selon devis signé n° ${quoteLabel} — 1 × ${(assignment.amountCents / 100).toLocaleString("fr-FR")} € HT — TVA ${assignmentVatRate(assignment)} % — TVA ${(assignmentVatCents(assignment) / 100).toLocaleString("fr-FR")} € — Total ${(assignmentBillableTtcCents(assignment) / 100).toLocaleString("fr-FR")} € TTC.`;
}

export function validateAssignment(assignment: CopyrightAssignment): string | null {
  if (!assignment.authorConfirmed) return "Confirmez que vous êtes l'auteur des photos ou que vous détenez les droits nécessaires.";
  if (assignment.secondPhotographer && (!assignment.secondPhotographerNames.trim() || !assignment.secondPhotographerWrittenOk)) {
    return "Indiquez le second photographe et confirmez l'accord écrit permettant de transmettre ses droits.";
  }
  if (!assignment.beneficiary.trim()) return "Indiquez le bénéficiaire de la cession.";
  if (!assignment.reproduction && !assignment.representation) return "Cédez au moins le droit de reproduction ou le droit de représentation.";
  if (assignment.supports.length === 0) return "Choisissez au moins un support.";
  if (assignment.destination.trim().length < 8) return "Décrivez la destination de l'usage autorisé.";
  if (assignment.exclusive && !assignment.exclusiveConfirmed) return "Confirmez le caractère exclusif de la cession.";
  if (assignment.durationKind !== "legal" && assignment.durationKind !== "fixed" && assignment.durationValue <= 0) {
    return "Indiquez une durée chiffrée.";
  }
  if (assignment.durationKind === "fixed" && (!assignment.durationFrom || !assignment.durationTo)) return "Indiquez les dates de début et de fin.";
  if (assignment.territory === "custom" && !assignment.territoryDetail.trim()) return "Précisez le territoire.";
  if (assignment.priceMode === "separate" && assignment.amountCents <= 0) return "Indiquez le prix de l'extension.";
  if (!assignment.vatExempt && assignment.priceMode === "separate" && !assignment.cessionConfirmed && assignment.vatRate === 10) {
    return "Confirmez que la ligne correspond à une cession de droits sur des photos originales, ou retenez 20 %.";
  }
  if ((assignment.usage === "social" || assignment.usage === "commercial") && !assignment.imageRightsOk) {
    return "Pour une publication publique ou commerciale, confirmez les autorisations de droit à l'image.";
  }
  const text = assignmentClause(assignment, "ce mariage");
  if (/\[[^\]]+\]/.test(text)) return "Complétez les mentions encore entre crochets avant l'envoi.";
  return null;
}

export function assignmentFromForm(form: FormData, defaults: CopyrightAssignment): CopyrightAssignment {
  const usageRaw = String(form.get("assignment_usage") ?? defaults.usage);
  const usage = isAssignmentUsage(usageRaw) ? usageRaw : defaults.usage;
  const seeded = defaultAssignment({
    usage,
    authorName: defaults.authorName,
    companyName: defaults.companyName,
    beneficiary: defaults.beneficiary,
    vatExempt: defaults.vatExempt,
    vatNumber: defaults.vatNumber,
  });
  const supports = form.getAll("assignment_support").map(String).filter(Boolean);
  const amount = String(form.get("assignment_amount") ?? "").replace(",", ".");
  const cents = Math.round(Number(amount) * 100);
  return {
    ...seeded,
    usage,
    authorConfirmed: form.get("assignment_author") === "on",
    secondPhotographer: form.get("assignment_second") === "on",
    secondPhotographerNames: String(form.get("assignment_second_names") ?? "").trim(),
    secondPhotographerWrittenOk: form.get("assignment_second_ok") === "on",
    beneficiary: String(form.get("assignment_beneficiary") ?? seeded.beneficiary).trim(),
    worksMode: form.get("assignment_works") === "selection" ? "selection" : "all_delivered",
    galleryRef: String(form.get("assignment_gallery") ?? "").trim(),
    fileNumbers: String(form.get("assignment_files") ?? "").trim(),
    rawExcluded: form.get("assignment_raw") !== "off",
    reproduction: form.get("assignment_reproduction") === "on",
    representation: form.get("assignment_representation") === "on",
    supports: supports.length > 0 ? supports : seeded.supports,
    destination: String(form.get("assignment_destination") ?? seeded.destination).trim(),
    exclusive: form.get("assignment_exclusive") === "on",
    exclusiveConfirmed: form.get("assignment_exclusive_ok") === "on",
    durationKind: (["legal", "years", "months", "fixed"] as const).includes(form.get("assignment_duration_kind") as never)
      ? (String(form.get("assignment_duration_kind")) as CopyrightAssignment["durationKind"])
      : seeded.durationKind,
    durationValue: Number(form.get("assignment_duration_value") ?? seeded.durationValue) || 0,
    durationStart: form.get("assignment_duration_start") === "date" ? "date" : "delivery",
    durationFrom: String(form.get("assignment_duration_from") ?? ""),
    durationTo: String(form.get("assignment_duration_to") ?? ""),
    territory: form.get("assignment_territory") === "france" || form.get("assignment_territory") === "custom" ? (form.get("assignment_territory") as "france" | "custom") : "world",
    territoryDetail: String(form.get("assignment_territory_detail") ?? "").trim(),
    paidAds: form.get("assignment_paid_ads") === "on",
    paidAdsLimit: String(form.get("assignment_paid_ads_limit") ?? "").trim(),
    thirdPartyTransfer: form.get("assignment_transfer") === "on",
    thirdPartyLimit: String(form.get("assignment_transfer_limit") ?? "").trim(),
    priceMode: form.get("assignment_price_mode") === "separate" || (form.get("assignment_price_mode") == null && seeded.priceMode === "separate") ? "separate" : "included",
    amountCents: Number.isFinite(cents) && String(form.get("assignment_amount") ?? "").trim() !== "" ? Math.max(0, cents) : seeded.amountCents,
    effect: form.get("assignment_effect") === "delivery_and_paid" ? "delivery_and_paid" : "delivery",
    technicalAdaptations: String(form.get("assignment_adaptations") ?? "").trim(),
    imageRightsOk: form.get("assignment_image") === "on",
    vatRate: form.get("assignment_vat_rate") === "20" ? 20 : 10,
    cessionConfirmed: form.get("assignment_cession") === "on",
    foreignClient: form.get("assignment_foreign") === "on",
  };
}
