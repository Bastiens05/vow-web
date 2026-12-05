import type { MetadataRoute } from "next";
import { isLandingOnly } from "@/lib/domain/landing-only";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isLandingOnly()) return [];
  const base = siteUrl();
  return ["/", "/mentions-legales", "/confidentialite", "/cgu"].map((path) => ({
    url: `${base}${path === "/" ? "/" : path}`,
  }));
}
