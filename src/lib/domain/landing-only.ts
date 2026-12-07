export function isLandingOnly(): boolean {
  return process.env.LANDING_ONLY === "1";
}

const EXACT = new Set(["/mentions-legales", "/confidentialite", "/cgu", "/tarifs", "/favicon.ico", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/api/presentation-interest"]);

export function landingDecision(pathname: string): "rewrite" | "allow" | "redirect" {
  if (pathname === "/") return "rewrite";
  if (pathname === "/ringlink" || pathname.startsWith("/ringlink/")) return "allow";
  if (pathname === "/presentation" || pathname.startsWith("/presentation/")) return "allow";
  if (EXACT.has(pathname)) return "allow";
  if (pathname.startsWith("/_next/")) return "allow";
  if (pathname.startsWith("/api/cron/")) return "allow";
  if (/\.(?:svg|png|jpg|jpeg|gif|webp|ico)$/i.test(pathname)) return "allow";
  return "redirect";
}
