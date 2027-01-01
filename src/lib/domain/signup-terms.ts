export const VENDOR_TERMS_VERSION = "2027-01-01";
export const COUPLE_TERMS_VERSION = "2027-01-01";

export function signupTermsVersion(role: "vendor" | "couple"): string {
  return role === "vendor" ? VENDOR_TERMS_VERSION : COUPLE_TERMS_VERSION;
}

export function signupTermsError(role: "vendor" | "couple"): string {
  return role === "vendor"
    ? "Acceptez les CGV et le contrat de sous-traitance des données."
    : "Acceptez les conditions générales d'utilisation.";
}

export function signupTermsAccepted(form: FormData): boolean {
  return form.get("terms") === "1";
}
