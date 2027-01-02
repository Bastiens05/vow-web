import { publicObjectUrl } from "@/lib/storage";

/** Name used for vendor avatars: business name first, then the person. */
export function vendorAvatarName(businessName?: string | null, fullName?: string | null): string {
  return (businessName ?? "").trim() || (fullName ?? "").trim() || "Prestataire";
}

/** Initials shown when the vendor has no saved logo. Always derived from the display name. */
export function vendorInitials(name: string | null | undefined): string {
  const parts = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function vendorShowsLogo(logoPath: string | null | undefined): boolean {
  return Boolean(logoPath && logoPath.trim());
}

/** Public URL of the saved vendor logo or profile photo. */
export function vendorLogoUrl(logoPath: string | null | undefined): string | null {
  if (!vendorShowsLogo(logoPath)) return null;
  return publicObjectUrl("vendor-media", logoPath!.trim());
}
