import { headers } from "next/headers";
import { siteUrl } from "@/lib/env";

/** Origine de la requête en cours, pour les liens créés sur une preview. */
export async function requestSiteUrl(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (!host) return siteUrl();
  const proto = headerStore.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`.replace(/\/$/, "");
}
