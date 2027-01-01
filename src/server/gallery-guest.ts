import { asCatalog, type GalleryCatalog } from "@/lib/domain/gallery-catalog";
import { galleryExpired, guestPasswordMatches, parseGuestToken } from "@/lib/domain/gallery-access";
import { hashGalleryPassword } from "@/lib/gallery/password";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";
import { loadGalleryCatalog } from "@/server/gallery-catalog";
import { getSession } from "@/server/session";
import { cookies } from "next/headers";

export async function loadGuestGallery(
  token: string,
  password?: string | null,
): Promise<{ ok: true; weddingId: string; catalog: GalleryCatalog } | { ok: false; status: number; error: string }> {
  const parsed = parseGuestToken(token);
  if (!parsed) return { ok: false, status: 404, error: "Lien introuvable." };
  const admin = serviceClient();
  const supabase = admin ?? (await createClient());
  let catalog: GalleryCatalog | null = null;
  const rpc = await supabase.rpc("gallery_guest_catalog" as never, { p_token: token } as never);
  const rpcData = !rpc.error ? (rpc as { data?: unknown }).data : null;
  if (rpcData && typeof rpcData === "object") {
    const payload = rpcData as { catalog?: unknown };
    catalog = asCatalog(payload.catalog);
  } else if (admin) {
    catalog = await loadGalleryCatalog(parsed.weddingId, admin);
  } else {
    const session = await getSession();
    if (session) catalog = await loadGalleryCatalog(parsed.weddingId);
    else return { ok: false, status: 503, error: "Le lien invité s'ouvre dès que le stockage serveur est configuré." };
  }
  if (!catalog || catalog.guestToken !== token) return { ok: false, status: 404, error: "Lien introuvable." };
  if (galleryExpired(catalog.expiresAt)) return { ok: false, status: 410, error: "Ce lien a expiré." };
  if (catalog.guestPasswordHash) {
    const jar = await cookies();
    const cookie = jar.get(`gallery_guest_${parsed.weddingId}`)?.value;
    const provided = password ? hashGalleryPassword(token, password) : cookie;
    if (!guestPasswordMatches(catalog.guestPasswordHash, provided)) {
      return { ok: false, status: 401, error: "Mot de passe requis." };
    }
  }
  return { ok: true, weddingId: parsed.weddingId, catalog };
}
