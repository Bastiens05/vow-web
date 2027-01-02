import type { Metadata } from "next";
import { InscriptionMockup } from "@/components/maquettes/inscription-mockup";
import "@/styles/maquette-inscription.css";

export const metadata: Metadata = {
  title: "Maquette inscription",
  robots: { index: false, follow: false },
};

export default async function MaquetteInscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ etape?: string }>;
}) {
  const requested = Number((await searchParams).etape);
  const step = Number.isInteger(requested) && requested >= 1 && requested <= 7 ? requested : 1;
  return <InscriptionMockup initialStep={step} />;
}
