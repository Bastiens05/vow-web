import type { VendorCategory } from "@/lib/domain/categories";

export type TradeId = VendorCategory;

export type TradeLink = {
  href: string;
  label: string;
  icon: string;
  primary?: boolean;
};

export type TradeTab = {
  id: string;
  label: string;
  suffix: string;
};

export type TradeQuestion = {
  theme: string;
  title: string;
  fields?: string[];
  choices?: string[];
  multiple?: boolean;
  date?: boolean;
  formula?: boolean;
};

export type OfferOptionPreset = {
  title: string;
  description: string;
  priceCents: number;
};

export type TradeConfig = {
  id: TradeId | "generic";
  photoModules: boolean;
  labels: {
    crewMember: string;
    crewSection: string;
    crewFallbackRole: string;
    subcontractLine: string;
    crewRights: string;
    productsDetail: string;
    teamDetail: string;
    importDetail: string;
    albumCost: string;
    labCost: string;
    costHint: string;
    deliveryRow: string;
    deliveryEmpty: string;
    deliveryOne: string;
    deliveryMany: string;
    publicationAuth: string;
    scoutStep: string;
    scoutStepVenue: (venue: string) => string;
    crewBrief: (name: string) => string;
    teamBrief: string;
  };
  home: {
    shortcuts: TradeLink[];
    deliveryHref: string;
  };
  wedding: {
    tabs: TradeTab[];
    deliverHref: (weddingId: string) => string;
    deliverLabel: string;
    showDeliver: boolean;
    showScout: boolean;
    showGallery: boolean;
    showPublicationAuth: boolean;
  };
  day: {
    goldenHour: boolean;
    shotList: string[] | null;
    shotHeading: string;
    coupleShotNote: string;
    scoutLink: boolean;
    crewSection: boolean;
  };
  quotes: {
    defaultOptions: OfferOptionPreset[];
    sampleTitle: string;
    quoteRights: string;
    invoiceRights: string;
    albumSupply: boolean;
  };
  firstMeeting: {
    questions: TradeQuestion[];
    shortThemes: Record<string, string>;
  };
  ai: {
    leadDraftIntro: string;
    vocabulary: string[];
  };
  delivery: {
    photoBoard: boolean;
    heading: string;
    prepareLabel: string;
    galleryHint: (couple: string) => string;
    footerPrimary: string;
    footerSecondary: string;
  };
};
