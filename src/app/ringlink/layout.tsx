import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import { headers } from "next/headers";
import "./ringlink.css";

const jost = Jost({
  subsets: ["latin"],
  weight: ["200", "300"],
  display: "swap",
  variable: "--font-ringlink",
});

const title = "Ringlink — Une alliance. Tous les liens.";
const description = "La plateforme qui réunit prestataires et mariés, du premier devis au dernier slow.";
const image = "/ringlink/opengraph-image";
const imageAlt = "Ringlink — Une alliance. Tous les liens. Bientôt disponible.";

function metadataBaseFrom(host: string | null, proto: string | null): URL | undefined {
  if (host) {
    const protocol = proto === "http" ? "http" : "https";
    try {
      return new URL(`${protocol}://${host}`);
    } catch {
      return undefined;
    }
  }
  const vercel = process.env.VERCEL_URL;
  if (!vercel) return undefined;
  return new URL(`https://${vercel}`);
}

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  return {
    metadataBase: metadataBaseFrom(host, headerStore.get("x-forwarded-proto")),
    title: { absolute: title },
    description,
    applicationName: "Ringlink",
    authors: [{ name: "Bastien Sellier", url: "https://bastiensellier.com" }],
    creator: "Bastien Sellier",
    alternates: { canonical: "/ringlink" },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      locale: "fr_FR",
      type: "website",
      siteName: "Ringlink",
      url: "/ringlink",
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
};

export default function RinglinkLayout({ children }: { children: React.ReactNode }) {
  return <div className={jost.variable}>{children}</div>;
}
