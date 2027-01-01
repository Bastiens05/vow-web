const PRODUCTION_HOST = "vow-web.vercel.app";
const CANONICAL_ORIGIN = "https://ringlink.fr";

export function canonicalHostRedirect(input: {
  host: string | null;
  pathname: string;
  search: string;
  vercelEnv?: string;
}): string | null {
  if (input.vercelEnv !== "production") return null;
  const host = (input.host ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
  if (host !== PRODUCTION_HOST) return null;
  const path = input.pathname.startsWith("/") ? input.pathname : `/${input.pathname}`;
  const search = input.search && !input.search.startsWith("?") ? `?${input.search}` : input.search;
  return `${CANONICAL_ORIGIN}${path}${search}`;
}
