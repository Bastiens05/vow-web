import type { VendorCategory } from "@/lib/domain/categories";
import { categoryLabel } from "@/lib/domain/categories";
import type { TradeConfig, TradeLink, TradeQuestion, TradeTab } from "./types";
import { PHOTOGRAPHER_QUESTIONS } from "./photographer";

const COMMON_QUESTIONS: TradeQuestion[] = PHOTOGRAPHER_QUESTIONS.slice(0, 9).map((question) =>
  question.theme === "Budget"
    ? {
        ...question,
        title: "Quel budget prévoient-ils pour cette prestation ?",
      }
    : question,
);

const GENERIC_FOLLOWUPS: TradeQuestion[] = [
  { theme: "Prestation", title: "Quelle durée de présence est prévue ?", choices: ["Quelques heures", "Demi-journée", "Journée", "Journée et soirée"] },
  { theme: "Prestation", title: "Y a-t-il des contraintes sur le lieu ?", choices: ["Accès limité", "Horaires stricts", "Aucune contrainte"] },
  { theme: "Prestation", title: "Souhaitez-vous un temps d'échange avant le mariage ?", choices: ["Oui", "Non"] },
  { theme: "Formule envisagée", title: "Quelle formule choisir ?", formula: true },
];

const COMMON_TABS: TradeTab[] = [
  { id: "apercu", label: "Aperçu", suffix: "" },
  { id: "devis", label: "Devis & factures", suffix: "/devis" },
  { id: "documents", label: "Documents", suffix: "/documents" },
  { id: "planning", label: "Planning du jour J", suffix: "/jour" },
];

const TAIL_TABS: TradeTab[] = [
  { id: "messages", label: "Messages", suffix: "/messages" },
  { id: "equipe", label: "Équipe", suffix: "/equipe" },
];

function moduleShortcut(category: VendorCategory | null): TradeLink {
  if (category === "dj") return { href: "/musique", label: "Musique", icon: "image" };
  if (category === "caterer") return { href: "/invites", label: "Invités", icon: "image" };
  if (category === "florist") return { href: "/fleurs", label: "Fleurs", icon: "image" };
  return { href: "/coffre-fort", label: "Documents", icon: "image" };
}

function moduleTab(category: VendorCategory | null): TradeTab | null {
  if (category === "dj") return { id: "musique", label: "Musique", suffix: "/pratique" };
  if (category === "caterer") return { id: "invites", label: "Invités", suffix: "/pratique" };
  if (category === "florist") return { id: "fleurs", label: "Compositions", suffix: "/pratique" };
  return { id: "pratique", label: "Suivi", suffix: "/pratique" };
}

export function genericTrade(category: VendorCategory | null): TradeConfig {
  const tradeName = category ? categoryLabel(category).toLowerCase() : "prestataire";
  const extra = moduleTab(category);
  return {
    id: category ?? "generic",
    photoModules: false,
    labels: {
      crewMember: "Renfort",
      crewSection: "Renforts",
      crewFallbackRole: "Assistant",
      subcontractLine: "Sous-traitance · prestataire indépendant",
      crewRights: "Contre-cadre de la mission et droits sur les livrables",
      productsDetail: "Options et suppléments",
      teamDetail: "Équipe et renforts",
      importDetail: "CSV, Google Drive",
      albumCost: "Produit",
      labCost: "Sous-traitance",
      costHint: "Produit, assistant, sous-traitance, emballage, envoi, déplacements.",
      deliveryRow: "Suivi de prestation",
      deliveryEmpty: "Aucune prestation en cours",
      deliveryOne: "1 prestation en cours",
      deliveryMany: "prestations en cours",
      publicationAuth: "Autorisation de diffusion",
      scoutStep: "Confirmer les infos du lieu",
      scoutStepVenue: (venue) => `Confirmer les infos de ${venue}`,
      crewBrief: (name) => `Brief de l'équipe, ${name}`,
      teamBrief: "Brief de l'équipe",
    },
    home: {
      shortcuts: [
        { href: "/mariages", label: "Mariages", icon: "calendar", primary: true },
        { href: "/dossiers", label: "Devis & factures", icon: "invoice" },
        { href: "/messages", label: "Messages", icon: "message" },
        { href: "/espace/rendez-vous", label: "Agenda", icon: "clock" },
        moduleShortcut(category),
      ],
      deliveryHref: "/livraisons",
    },
    wedding: {
      tabs: extra ? [...COMMON_TABS, extra, ...TAIL_TABS] : [...COMMON_TABS, ...TAIL_TABS],
      deliverHref: (weddingId) => `/mariage/${weddingId}/pratique`,
      deliverLabel: "Suivre",
      showDeliver: true,
      showScout: false,
      showGallery: false,
      showPublicationAuth: false,
    },
    day: {
      goldenHour: false,
      shotList: ["Arrivée et installation", "Temps fort de la prestation", "Fin de mission"],
      shotHeading: "Points de contrôle",
      coupleShotNote: "La liste est tenue avec le prestataire.",
      scoutLink: false,
      crewSection: true,
    },
    quotes: {
      defaultOptions: [],
      sampleTitle: "Prestation de mariage",
      quoteRights:
        "Le prestataire reste titulaire des droits sur les livrables. Après paiement intégral, il cède au couple, à titre non exclusif, un droit d'usage privé et non commercial. Toute diffusion publique ou commerciale nécessite un accord écrit distinct.",
      invoiceRights:
        "Le prestataire reste titulaire des droits sur les livrables. Après paiement intégral, il cède au couple, à titre non exclusif, un droit d'usage privé et non commercial.",
      albumSupply: false,
    },
    firstMeeting: {
      questions: [
        ...COMMON_QUESTIONS.slice(0, 9),
        {
          theme: "Budget",
          title: "Quel budget prévoient-ils pour cette prestation ?",
          choices: ["Moins de 1 500 €", "1 500 à 2 500 €", "2 500 à 3 500 €", "Plus de 3 500 €"],
        },
        PHOTOGRAPHER_QUESTIONS[10]!,
        ...GENERIC_FOLLOWUPS,
      ],
      shortThemes: {
        "Les mariés": "Mariés",
        "Date et lieux": "Lieux",
        Invités: "Invités",
        Déroulé: "Déroulé",
        "Style et envies": "Style",
        Budget: "Budget",
        "Autres prestataires": "Prestataires",
        Prestation: "Presta",
        "Formule envisagée": "Formule",
      },
    },
    ai: {
      leadDraftIntro: `Tu prépares un brouillon pour un ${tradeName}.`,
      vocabulary: ["prestation", "livraison", "planning", "équipe"],
    },
    delivery: {
      photoBoard: false,
      heading: "Suivi de prestation",
      prepareLabel: "Mettre à jour le suivi",
      galleryHint: (couple) => `Ouvrir le suivi de ${couple}`,
      footerPrimary: "Les informations du couple restent limitées à ce mariage.",
      footerSecondary: "Suivi conservé le temps de la prestation · RGPD",
    },
  };
}
