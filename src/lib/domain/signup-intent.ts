import { readActivityProfile, type ActivityProfile } from "@/lib/domain/activity-profile";
import { frenchVatNumberError } from "@/lib/domain/company-profile";
import { siretSignupError } from "@/lib/domain/vendor-signup";
import { isVendorCategory, type VendorCategory } from "@/lib/domain/categories";
import { frenchDateToIso } from "@/lib/domain/french-date";
import { isVendorPlan, type VendorPlan } from "@/lib/domain/plans";
import { normalizeReferralCode } from "@/lib/domain/referral";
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
  partnerOne: string;
  partnerOneLast: string;
  partnerTwo: string;
  partnerTwoLast: string;
  weddingDate: string;
  plan: VendorPlan | null;
  referralCode: string | null;
  activity: ActivityProfile | null;
  siret: string;
  mediatorName: string;
  mediatorWebsite: string;
  street: string;
  postcode: string;
  vatNumber: string;
};

function planFrom(value: string): VendorPlan | null {
  return isVendorPlan(value) ? value : null;
}

function text(form: FormData, key: string, max: number): string {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

export function readSignupIntent(form: FormData, role: "vendor" | "couple" | null): SignupIntent {
  const categoryRaw = text(form, "category", 40);
  const volumeRaw = text(form, "weddings_per_year", 8);
  return {
    role,
    fullName: [text(form, "first_name", 80), text(form, "last_name", 80)].filter(Boolean).join(" ") || text(form, "full_name", 120),
    businessName: text(form, "business_name", 120),
    category: isVendorCategory(categoryRaw) ? categoryRaw : null,
    city: text(form, "city", 120),
    phone: text(form, "phone", 40),
    website: text(form, "website", 200),
    instagram: text(form, "instagram", 80).replace(/^@/, ""),
    weddingsPerYear: isWeddingVolume(volumeRaw) ? volumeRaw : "",
    partnerOne: text(form, "partner_one", 80),
    partnerOneLast: text(form, "partner_one_last", 80),
    partnerTwo: text(form, "partner_two", 80),
    partnerTwoLast: text(form, "partner_two_last", 80),
    weddingDate: frenchDateToIso(text(form, "wedding_date", 10)) ?? "",
    plan: planFrom(text(form, "plan", 20) || text(form, "formule", 20)),
    referralCode: normalizeReferralCode(text(form, "parrain", 12)),
    activity: readSignupActivity(form),
    siret: text(form, "siret", 20).replace(/\s/g, ""),
    mediatorName: text(form, "mediator_name", 240),
    mediatorWebsite: text(form, "mediator_website", 240),
    street: text(form, "street", 160),
    postcode: text(form, "postcode", 12),
    vatNumber: text(form, "vat_number", 20).replace(/\s/g, "").toUpperCase(),
  };
}

function readSignupActivity(form: FormData): ActivityProfile | null {
  const legalStatus = text(form, "legal_status", 40);
  const vatFranchise = text(form, "vat_franchise", 8);
  const urssafNature = text(form, "urssaf_nature", 40) || "liberal";
  const hasAccountant = text(form, "has_accountant", 8) || "non";
  return readActivityProfile({ legalStatus, urssafNature, vatFranchise, hasAccountant });
}

export function vendorIntentReady(intent: SignupIntent): boolean {
  const siretOk = siretSignupError(intent.siret) === null;
  return Boolean(
    intent.category &&
      intent.businessName.length >= 2 &&
      intent.activity &&
      siretOk &&
      intent.mediatorName.length >= 2 &&
      intent.mediatorWebsite.length >= 4 &&
      intent.street.length >= 3 &&
      /^\d{5}$/.test(intent.postcode) &&
      intent.city.length >= 2 &&
      (intent.activity?.vatFranchise !== false || frenchVatNumberError(intent.vatNumber, intent.siret) === null),
  );
}

export function coupleProfileName(intent: Pick<SignupIntent, "partnerOne" | "partnerOneLast">): string {
  return [intent.partnerOne, intent.partnerOneLast].map((part) => part.trim()).filter(Boolean).join(" ").slice(0, 120);
}

export function coupleIntentReady(intent: SignupIntent): boolean {
  return Boolean(
    intent.partnerOne.length >= 2 &&
      intent.partnerOneLast.length >= 2 &&
      intent.partnerTwo.length >= 2 &&
      intent.partnerTwoLast.length >= 2 &&
      /^\d{4}-\d{2}-\d{2}$/.test(intent.weddingDate),
  );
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
    if (intent.activity) {
      data.legal_status = intent.activity.legalStatus;
      data.urssaf_nature = intent.activity.urssafNature;
      data.vat_franchise = intent.activity.vatFranchise ? "oui" : "non";
      data.has_accountant = intent.activity.hasAccountant ? "oui" : "non";
      data.siret = intent.siret;
      data.mediator_name = intent.mediatorName;
      data.mediator_website = intent.mediatorWebsite;
      data.street = intent.street;
      data.postcode = intent.postcode;
      data.vat_number = intent.vatNumber;
    }
    if (!data.full_name) data.full_name = intent.businessName;
  }
  if (coupleIntentReady(intent)) {
    data.partner_one = intent.partnerOne;
    data.partner_one_last = intent.partnerOneLast;
    data.partner_two = intent.partnerTwo;
    data.partner_two_last = intent.partnerTwoLast;
    data.wedding_date = intent.weddingDate;
    data.city = intent.city;
    if (!data.full_name) data.full_name = coupleProfileName(intent);
  }
  if (intent.plan) data.plan = intent.plan;
  if (intent.referralCode) data.parrain = intent.referralCode;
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
    "partner_one",
    "partner_one_last",
    "partner_two",
    "partner_two_last",
    "wedding_date",
    "plan",
    "formule",
    "parrain",
    "legal_status",
    "urssaf_nature",
    "vat_franchise",
    "has_accountant",
    "siret",
    "mediator_name",
    "mediator_website",
    "street",
    "postcode",
    "vat_number",
  ]) {
    const value = source[key];
    if (typeof value === "string") form.set(key, value);
  }
  const role = source.role === "vendor" || source.role === "couple" ? source.role : null;
  return readSignupIntent(form, role);
}
