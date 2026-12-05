function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim().replace(/\/$/, "");
  return trimmed ? trimmed : undefined;
}

type OriginEnv = {
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
};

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

/**
 * Pages légales. En preview, l'image est celle de CE déploiement (VERCEL_URL + /og.png).
 * On n'envoie pas vers vow-web.vercel.app/ringlink/opengraph-image : cette route n'y est pas.
 */
export function legalMetadataBase(env?: OriginEnv): string | undefined {
  const source = env ?? (process.env as OriginEnv);
  if (source.VERCEL_ENV === "preview") {
    const host = clean(source.VERCEL_URL);
    return host ? `https://${host}` : undefined;
  }
  const configured = clean(source.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;
  const vercel = clean(source.VERCEL_URL);
  return vercel ? `https://${vercel}` : undefined;
}

export function legalShareImage(env?: OriginEnv): string {
  const origin = legalMetadataBase(env);
  return origin ? `${origin}/og.png` : "/og.png";
}

export function ringlinkShareImages(env?: OriginEnv): { openGraph: string; twitter: string } {
  const source = env ?? (process.env as OriginEnv);
  const publicOrigin = clean(source.NEXT_PUBLIC_SITE_URL);
  const origin = publicOrigin ?? ringlinkSiteOrigin(source);
  const openGraph = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";
  const twitter = origin ? `${origin}/ringlink/twitter-image` : "/ringlink/twitter-image";
  return { openGraph, twitter };
}
