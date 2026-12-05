import type { Metadata } from "next";
import { RinglinkPage } from "@/components/ringlink/ringlink-page";
import { ringlinkSiteOrigin } from "@/lib/domain/ringlink-origin";

const title = "Ringlink — Une alliance. Tous les liens.";
const description = "La plateforme qui réunit prestataires et mariés, du premier devis au dernier slow.";
const imageAlt = "Ringlink — Une alliance. Tous les liens. Bientôt disponible.";

const origin = ringlinkSiteOrigin();
const landingOnly = process.env.LANDING_ONLY === "1";
const openGraphImage = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";
const twitterImage = origin ? `${origin}/ringlink/twitter-image` : "/ringlink/twitter-image";

export const metadata: Metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: { absolute: title },
  description,
  applicationName: "Ringlink",
  authors: [{ name: "Bastien Sellier", url: "https://bastiensellier.com" }],
  creator: "Bastien Sellier",
  alternates: { canonical: landingOnly ? "/" : "/ringlink" },
  robots: { index: true, follow: true },
  openGraph: {
    title,
    description,
    locale: "fr_FR",
    type: "website",
    siteName: "Ringlink",
    url: landingOnly ? "/" : "/ringlink",
    images: [{ url: openGraphImage, width: 1200, height: 630, alt: imageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [twitterImage],
  },
};

export default function Page() {
  return <RinglinkPage />;
}
