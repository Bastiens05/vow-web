export function appPath(pathname: string): string {
  if (pathname === "/dashboard/vault") return "/coffre-fort";
  if (pathname === "/dashboard/billing") return "/abonnement";
  if (pathname === "/dashboard/settings") return "/reglages";
  if (pathname === "/dashboard/messages") return "/messages";
  const wedding = /^\/dashboard\/weddings\/([^/]+)(\/.*)?$/.exec(pathname);
  if (wedding) return `/mariage/${wedding[1]}${wedding[2] ?? ""}`;
  return pathname;
}

export function weddingIdFromPath(pathname: string): string | null {
  const path = appPath(pathname);
  return /^\/mariage\/([^/]+)/.exec(path)?.[1] ?? null;
}
