function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim().replace(/\/$/, "");
  return trimmed ? trimmed : undefined;
}

export type OriginEnv = {
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  host?: string;
  proto?: string;
};

export function isLocalHost(value: string | undefined): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  const host = trimmed.replace(/^https?:\/\//, "").split("/")[0]?.split(":")[0]?.toLowerCase() ?? "";
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".localhost");
}

function asOrigin(value: string | undefined): string | undefined {
  const trimmed = clean(value);
  if (!trimmed) return undefined;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

/** Base des images publiques. Jamais l'hôte éphémère VERCEL_URL. */
export function publicMetadataBase(env?: OriginEnv): string | undefined {
  const source = env ?? (process.env as OriginEnv);
  return asOrigin(source.NEXT_PUBLIC_SITE_URL) ?? asOrigin(source.VERCEL_PROJECT_PRODUCTION_URL);
}

export function publicOgImage(env?: OriginEnv): string {
  const origin = publicMetadataBase(env);
  return origin ? `${origin}/og.png` : "/og.png";
}

function publicConfigured(value: string | undefined): string | undefined {
  const origin = asOrigin(value);
  if (!origin || isLocalHost(origin)) return undefined;
  return origin;
}

function requestOrigin(host: string | undefined, proto: string | undefined): string | undefined {
  const bare = host?.split(",")[0]?.trim();
  if (!bare || isLocalHost(bare)) return undefined;
  const scheme = proto?.split(",")[0]?.trim() === "http" ? "http" : "https";
  return `${scheme}://${bare}`;
}

// ringlink.fr ne sert que la vitrine. Revenir à https://ringlink.fr quand l'application y sera migrée.
const PUBLIC_SITE_FALLBACK = "https://vow-web.vercel.app";

/** Lien envoyé à un invité ou à un RSVP. Jamais l'hôte de preview, jamais VERCEL_URL. */
export function publicLinkOrigin(env?: OriginEnv): string {
  const source = env ?? (process.env as OriginEnv);
  return publicConfigured(source.NEXT_PUBLIC_SITE_URL) ?? PUBLIC_SITE_FALLBACK;
}

/** Origine publique de Ringlink. Jamais 127.0.0.1 quand un hôte public est connu. */
export function ringlinkSiteOrigin(env?: OriginEnv): string | undefined {
  const source = env ?? (process.env as OriginEnv);
  const configured = publicConfigured(source.NEXT_PUBLIC_SITE_URL);
  const vercel = publicConfigured(source.VERCEL_URL);
  const branch = publicConfigured(source.VERCEL_BRANCH_URL);
  const production = publicConfigured(source.VERCEL_PROJECT_PRODUCTION_URL);
  const requested = requestOrigin(source.host, source.proto);
  if (source.VERCEL_ENV === "preview") {
    return branch ?? vercel ?? requested ?? configured ?? production;
  }
  return configured ?? requested ?? branch ?? vercel ?? production;
}

export function ringlinkShareImages(env?: OriginEnv): { openGraph: string; twitter: string } {
  const source = env ?? (process.env as OriginEnv);
  const publicOrigin = publicConfigured(source.NEXT_PUBLIC_SITE_URL);
  const origin = publicOrigin ?? ringlinkSiteOrigin(source);
  const openGraph = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";
  const twitter = origin ? `${origin}/ringlink/twitter-image` : "/ringlink/twitter-image";
  return { openGraph, twitter };
}
