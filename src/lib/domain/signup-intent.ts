import { isMusicKind, isVendorCategory, type MusicKind, type VendorCategory } from "@/lib/domain/categories";
import { frenchDateToIso } from "@/lib/domain/french-date";
import { isVendorPlan, type VendorPlan } from "@/lib/domain/plans";
import { isWeddingVolume, type WeddingVolume } from "@/lib/domain/volume";

export type SignupIntent = {
  role: "vendor" | "couple" | null;
  fullName: string;
  businessName: string;
  category: VendorCategory | null;
  city: string;
  phone: string;
  website: string;
  instagram: string;
  weddingsPerYear: WeddingVolume | "";
  musicKind: MusicKind | "";
  partnerOne: string;
  partnerOneLast: string;
  partnerTwo: string;
  partnerTwoLast: string;
  weddingDate: string;
  plan: VendorPlan | null;
};

function planFrom(value: string): VendorPlan | null {
  return isVendorPlan(value) ? value : null;
}

function text(form: FormData, key: string, max: number): string {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

export function readSignupIntent(form: FormData, role: "vendor" | "couple" | null): SignupIntent {
  const categoryRaw = text(form, "category", 40);
  const category = isVendorCategory(categoryRaw) ? categoryRaw : null;
  const volumeRaw = text(form, "weddings_per_year", 8);
  const musicRaw = text(form, "music_kind", 20);
  return {
    role,
    fullName: text(form, "full_name", 120),
    businessName: text(form, "business_name", 120),
    category,
    city: text(form, "city", 120),
    phone: text(form, "phone", 40),
    website: text(form, "website", 200),
    instagram: text(form, "instagram", 80).replace(/^@/, ""),
    weddingsPerYear: isWeddingVolume(volumeRaw) ? volumeRaw : "",
    musicKind: category === "dj" && isMusicKind(musicRaw) ? musicRaw : "",
    partnerOne: text(form, "partner_one", 80),
    partnerOneLast: text(form, "partner_one_last", 80),
    partnerTwo: text(form, "partner_two", 80),
    partnerTwoLast: text(form, "partner_two_last", 80),
    weddingDate: frenchDateToIso(text(form, "wedding_date", 10)) ?? "",
    plan: planFrom(text(form, "plan", 20)),
  };
}

export function vendorIntentReady(intent: SignupIntent): boolean {
  return Boolean(intent.category && intent.businessName.trim().length >= 2);
}

export function coupleNamesReady(intent: Pick<SignupIntent, "partnerOne" | "partnerTwo">): boolean {
  return intent.partnerOne.trim().length >= 2 && intent.partnerTwo.trim().length >= 2;
}

/** Accepts « Zoé & Yann », « Zoé et Yann » or two separate first names. */
export function splitCoupleFirstNames(value: string): { partnerOne: string; partnerTwo: string } | null {
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  const parts = cleaned.split(/\s+(?:&|et)\s+/i).map((part) => part.trim()).filter(Boolean);
  if (parts.length !== 2) return null;
  if (parts[0].length < 2 || parts[1].length < 2) return null;
  return { partnerOne: parts[0].slice(0, 80), partnerTwo: parts[1].slice(0, 80) };
}

export function fillCoupleNames(intent: SignupIntent): SignupIntent {
  if (coupleNamesReady(intent)) return intent;
  const split = splitCoupleFirstNames(intent.fullName) ?? splitCoupleFirstNames(`${intent.partnerOne} ${intent.partnerTwo}`.trim());
  if (!split) return intent;
  return { ...intent, partnerOne: intent.partnerOne || split.partnerOne, partnerTwo: intent.partnerTwo || split.partnerTwo };
}

/** An invited vendor can open the trial without a city. The trade and the business name are enough. */
export function vendorInviteReady(intent: SignupIntent): boolean {
  return Boolean(intent.category && intent.businessName.length >= 2);
}

export function coupleProfileName(intent: Pick<SignupIntent, "partnerOne" | "partnerOneLast">): string {
  return [intent.partnerOne, intent.partnerOneLast].map((part) => part.trim()).filter(Boolean).join(" ").slice(0, 120);
}

export function signupMissing(input: {
  email: string;
  password: string;
  intent: SignupIntent;
  kind: "vendor" | "couple" | "invite-vendor" | "account";
  emailValid: boolean;
}): string[] {
  const missing: string[] = [];
  if (!input.emailValid) missing.push("un e-mail valide");
  if (input.password.length < 8) missing.push("un mot de passe d'au moins 8 caractères");
  if (input.kind === "vendor" || input.kind === "invite-vendor") {
    if (!input.intent.category) missing.push("le métier");
    if (input.intent.businessName.trim().length < 2) missing.push("le nom de l'activité");
  }
  if (input.kind === "couple") {
    if (input.intent.partnerOne.trim().length < 2) missing.push("votre prénom");
    if (input.intent.partnerTwo.trim().length < 2) missing.push("le prénom de votre moitié");
  }
  return missing;
}

export function coupleIntentReady(intent: SignupIntent): boolean {
  return coupleNamesReady(intent) && Boolean(frenchDateToIso(intent.weddingDate));
}

export function intentMetadata(intent: SignupIntent): Record<string, string> {
  const data: Record<string, string> = {};
  if (intent.role) data.role = intent.role;
  if (intent.fullName) data.full_name = intent.fullName;
  if (vendorIntentReady(intent) && intent.category) {
    data.business_name = intent.businessName;
    data.category = intent.category;
    data.city = intent.city;
    data.phone = intent.phone;
    data.website = intent.website;
    data.instagram = intent.instagram;
    if (intent.weddingsPerYear) data.weddings_per_year = intent.weddingsPerYear;
    if (intent.category === "dj" && intent.musicKind) data.music_kind = intent.musicKind;
    if (!data.full_name) data.full_name = intent.businessName;
  }
  if (coupleNamesReady(intent)) {
    data.partner_one = intent.partnerOne;
    data.partner_one_last = intent.partnerOneLast;
    data.partner_two = intent.partnerTwo;
    data.partner_two_last = intent.partnerTwoLast;
    if (intent.weddingDate) data.wedding_date = intent.weddingDate;
    if (intent.city) data.city = intent.city;
    if (!data.full_name) data.full_name = coupleProfileName(intent);
  }
  if (intent.plan) data.plan = intent.plan;
  return data;
}

export function intentFromMetadata(metadata: Record<string, unknown> | null | undefined): SignupIntent {
  const form = new FormData();
  const source = metadata ?? {};
  for (const key of [
    "full_name",
    "business_name",
    "category",
    "city",
    "phone",
    "website",
    "instagram",
    "weddings_per_year",
    "music_kind",
    "partner_one",
    "partner_one_last",
    "partner_two",
    "partner_two_last",
    "wedding_date",
    "plan",
  ]) {
    const value = source[key];
    if (typeof value === "string") form.set(key, value);
  }
  const role = source.role === "vendor" || source.role === "couple" ? source.role : null;
  return readSignupIntent(form, role);
}
