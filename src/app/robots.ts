import type { MetadataRoute } from "next";
import { isLandingOnly } from "@/lib/domain/landing-only";

export default function robots(): MetadataRoute.Robots {
  if (!isLandingOnly()) return { rules: { userAgent: "*", allow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: ["/$", "/mentions-legales", "/confidentialite", "/cgu", "/ringlink"],
      disallow: "/",
    },
  };
}
