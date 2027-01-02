import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Instrument_Serif, Inter, Jost, Playfair_Display } from "next/font/google";
import { CookieConsent, CookieManageButton } from "@/components/consent/cookie-consent";
import { FrenchValidity } from "@/components/forms/french-validity";
import { RinglinkAppClass } from "@/components/layout/ringlink-app-class";
import { gaMeasurementId } from "@/lib/analytics";
import "./globals.css";
import "@/styles/mockups.css";
import "@/styles/vendor-desk.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: true });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument", display: "swap", preload: false });
const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap", preload: true });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400"], variable: "--font-cormorant", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400"], variable: "--font-playfair", display: "swap", preload: false });

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
};

export const metadata: Metadata = {
  title: { default: "RINGLINK", template: "%s · RINGLINK" },
  description: "L'application du mariage de demain.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "RINGLINK",
    description: "L'application du mariage de demain.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const measurementId = gaMeasurementId();
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={`${inter.variable} ${instrument.variable} ${jost.variable} ${cormorant.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-ivory text-ink">
        {measurementId ? (
          <script
            dangerouslySetInnerHTML={{
              __html:
                "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});",
            }}
          />
        ) : null}
        <FrenchValidity />
        <RinglinkAppClass />
        {children}
        {measurementId ? (
          <>
            <CookieConsent measurementId={measurementId} />
            <footer className="cookie-foot">
              <CookieManageButton />
            </footer>
          </>
        ) : null}
      </body>
    </html>
  );
}
