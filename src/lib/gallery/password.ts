import { createHash, randomBytes } from "node:crypto";

export function hashGalleryPassword(token: string, password: string): string {
  return createHash("sha256").update(`${token}:${password}`).digest("hex");
}

export function newGuestToken(weddingId: string): string {
  return `${weddingId}.${randomBytes(18).toString("hex")}`;
}
