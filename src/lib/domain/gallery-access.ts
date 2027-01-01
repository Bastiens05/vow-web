export function canAccessPrivateGallery(input: {
  couple: boolean;
  vendorCategory: string | null | undefined;
}): boolean {
  return input.couple || input.vendorCategory === "photographer";
}

export function galleryExpired(expiresAt: string | null | undefined, now = Date.now()): boolean {
  if (!expiresAt) return false;
  const stamp = Date.parse(expiresAt);
  return Number.isFinite(stamp) && stamp < now;
}

export function canDownloadFromGallery(input: {
  photographer: boolean;
  couple: boolean;
  guest: boolean;
  guestDownload: boolean;
}): boolean {
  if (input.photographer || input.couple) return true;
  return input.guest && input.guestDownload;
}

export function guestPasswordMatches(expectedHash: string | null | undefined, providedHash: string | null | undefined): boolean {
  if (!expectedHash) return true;
  return Boolean(providedHash) && expectedHash === providedHash;
}

export function parseGuestToken(token: string): { weddingId: string; secret: string } | null {
  const trimmed = token.trim();
  const dot = trimmed.indexOf(".");
  if (dot < 8) return null;
  const weddingId = trimmed.slice(0, dot);
  const secret = trimmed.slice(dot + 1);
  if (!/^[0-9a-f-]{36}$/i.test(weddingId) || secret.length < 16) return null;
  return { weddingId, secret };
}
