function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim().replace(/\/$/, "");
  return trimmed ? trimmed : undefined;
}

type OriginEnv = {
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
};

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

/** Origine publique de Ringlink. En preview, l'URL du déploiement prime sur le site de production. */
export function ringlinkSiteOrigin(env?: OriginEnv): string | undefined {
  const source = env ?? (process.env as OriginEnv);
  const configured = clean(source.NEXT_PUBLIC_SITE_URL);
  const vercel = clean(source.VERCEL_URL);
  const branch = clean(source.VERCEL_BRANCH_URL);
  if (source.VERCEL_ENV === "preview") {
    const host = branch || vercel;
    return host ? `https://${host}` : undefined;
  }
  if (configured) return configured;
  if (vercel) return `https://${vercel}`;
  return undefined;
}

export function ringlinkShareImages(env?: OriginEnv): { openGraph: string; twitter: string } {
  const source = env ?? (process.env as OriginEnv);
  const publicOrigin = clean(source.NEXT_PUBLIC_SITE_URL);
  const origin = publicOrigin ?? ringlinkSiteOrigin(source);
  const openGraph = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";
  const twitter = origin ? `${origin}/ringlink/twitter-image` : "/ringlink/twitter-image";
  return { openGraph, twitter };
}
