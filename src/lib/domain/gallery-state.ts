export const GALLERY_MOMENTS = ["Préparatifs", "Cérémonie", "Couple", "Cocktail", "Soirée"] as const;
export type GalleryMoment = (typeof GALLERY_MOMENTS)[number];

export type GalleryLock = {
  fileId: string | null;
  moment: string | null;
  lockedByRole: "couple" | "photographer";
  photographerName: string;
};

export type GallerySelection = {
  key: string;
  label: string;
  quotaMin: number;
  quotaMax: number;
  extraPriceCents: number;
  dueOn: string | null;
  message: string;
  fileIds: string[];
  comments: Record<string, string>;
  validatedAt: string | null;
  validatedBy: string | null;
};

export type GalleryProof = {
  kind: "selection" | "bat" | "vendor_share" | "guest_link";
  productKey: string | null;
  actorName: string;
  recordedAt: string;
  payload: Record<string, string | number | boolean | null>;
};

export type GalleryState = {
  vendorShareConsent: boolean;
  vendorShareConsentAt: string | null;
  facesEnabled: boolean;
  guestMoments: Record<string, boolean>;
  guestDownloadHd: boolean;
  guestExpiresAt: string | null;
  locks: GalleryLock[];
  selections: GallerySelection[];
  proofs: GalleryProof[];
  batApprovedAt: string | null;
  batApprovedBy: string | null;
  deliverySeen: boolean;
  persisted: "tables" | "fallback" | "memory";
};

export const FACE_BUBBLES_NOTE = "AIPD à faire avant activation";

export function faceBubblesEnabled(): boolean {
  return process.env.FEATURE_FACE_BUBBLES === "true";
}

export function emptyGalleryState(): GalleryState {
  return {
    vendorShareConsent: false,
    vendorShareConsentAt: null,
    facesEnabled: false,
    guestMoments: {
      Préparatifs: false,
      Cérémonie: true,
      Couple: true,
      Cocktail: true,
      Soirée: true,
    },
    guestDownloadHd: false,
    guestExpiresAt: null,
    locks: [],
    selections: [
      {
        key: "album",
        label: "Album 30×30",
        quotaMin: 40,
        quotaMax: 60,
        extraPriceCents: 300,
        dueOn: null,
        message: "Choisissez les photos qui racontent votre journée.",
        fileIds: [],
        comments: {},
        validatedAt: null,
        validatedBy: null,
      },
    ],
    proofs: [],
    batApprovedAt: null,
    batApprovedBy: null,
    deliverySeen: false,
    persisted: "memory",
  };
}

export function momentLocked(state: GalleryState, moment: string): GalleryLock | null {
  return state.locks.find((lock) => lock.moment === moment && !lock.fileId) ?? null;
}

export function fileLocked(state: GalleryState, fileId: string, moment?: string | null): GalleryLock | null {
  const direct = state.locks.find((lock) => lock.fileId === fileId);
  if (direct) return direct;
  if (moment) return momentLocked(state, moment);
  return null;
}

export function lockLabel(lock: GalleryLock | null): string | null {
  if (!lock) return null;
  if (lock.lockedByRole === "photographer") {
    return `Verrouillé par ${lock.photographerName || "le photographe"}`;
  }
  return "Privée";
}

export function extraSelectionCents(selection: GallerySelection): number {
  const extra = Math.max(0, selection.fileIds.length - selection.quotaMax);
  return extra * selection.extraPriceCents;
}

export function parisStamp(date = new Date()): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}
