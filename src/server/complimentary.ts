/** Liste serveur, jamais envoyée au navigateur. Vide tant que la variable n'est pas posée. */
export function complimentaryVendorEmails(raw = process.env.COMPLIMENTARY_VENDOR_EMAILS): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter((value) => value.includes("@")),
  );
}

export function isComplimentaryVendor(email: string | null | undefined, raw?: string): boolean {
  if (!email) return false;
  return complimentaryVendorEmails(raw).has(email.trim().toLowerCase());
}
