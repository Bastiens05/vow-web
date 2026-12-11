import { headers } from "next/headers";
import { publicLinkOrigin, ringlinkSiteOrigin, type OriginEnv } from "@/lib/domain/ringlink-origin";

/** Origine de la requête, puis les variables publiques. Jamais 127.0.0.1 si un hôte public est connu. */
export async function requestSiteUrl(): Promise<string> {
  let host: string | undefined;
  let proto: string | undefined;
  try {
    const store = await headers();
    host = store.get("x-forwarded-host") ?? store.get("host") ?? undefined;
    proto = store.get("x-forwarded-proto") ?? undefined;
  } catch {
    host = undefined;
  }
  const env = process.env as OriginEnv;
  return ringlinkSiteOrigin({ ...env, host, proto }) ?? "http://127.0.0.1:3000";
}

/** URL publique des liens d'invitation et de RSVP. Ne lit pas l'hôte de la requête. */
export function publicLinkUrl(): string {
  return publicLinkOrigin(process.env as OriginEnv);
}

/** Lien à montrer ou à envoyer. Le domaine public configuré, jamais l'hôte d'un déploiement. */
export function shareableUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${publicLinkUrl()}${suffix}`;
}
