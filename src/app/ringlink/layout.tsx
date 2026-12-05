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
const description =
  "Une alliance. Tous les liens. Ringlink, l'espace des prestataires de mariage : devis, messages et documents. Gratuit pour les couples. Tout le mariage au même endroit. Bientôt disponible.";

export const metadata: Metadata = {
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
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
};

export default function RinglinkLayout({ children }: { children: React.ReactNode }) {
  return <div className={jost.variable}>{children}</div>;
}
