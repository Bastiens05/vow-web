import type { MetadataRoute } from "next";
import { isLandingOnly } from "@/lib/domain/landing-only";
import { requestSiteUrl } from "@/server/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isLandingOnly()) return [];
  const base = await requestSiteUrl();
  return ["/", "/mentions-legales", "/confidentialite", "/cgu"].map((path) => ({
    url: `${base}${path === "/" ? "/" : path}`,
  }));
}
