import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./ringlink.css";

const jost = Jost({
  subsets: ["latin"],
  weight: ["200", "300"],
  display: "swap",
  variable: "--font-ringlink",
});

const title = "Ringlink — Une alliance. Tous les liens.";
const description = "La plateforme qui réunit prestataires et mariés, du premier devis au dernier slow.";
const imageAlt = "Ringlink — Une alliance. Tous les liens. Bientôt disponible.";

function siteOrigin(): string | undefined {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  const vercel = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
  if (vercel) return `https://${vercel}`;
  return undefined;
}

const origin = siteOrigin();
const landingOnly = process.env.LANDING_ONLY === "1";
const metadataBase = origin ? new URL(origin) : undefined;
const openGraphImage = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";
const twitterImage = origin ? `${origin}/ringlink/twitter-image` : "/ringlink/twitter-image";

export const metadata: Metadata = {
  metadataBase,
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

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
};

export default function RinglinkLayout({ children }: { children: React.ReactNode }) {
  return <div className={jost.variable}>{children}</div>;
}
