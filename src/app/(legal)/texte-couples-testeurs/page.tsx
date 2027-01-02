import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { LegalMarkdown } from "@/lib/legal-markdown";

export const metadata: Metadata = { title: "Texte pour les couples" };
export const revalidate = 3600;

export default function TesterCouplesTextPage() {
  const source = readFileSync(join(process.cwd(), "src/content/texte-couples-testeurs.md"), "utf8");
  return (
    <LegalScreen title="Vos données personnelles">
      <p className="mb-4 text-sm leading-6">
        À envoyer au couple avant d&apos;enregistrer ses données, ou à intégrer au devis ou au contrat. Complétez les champs entre crochets.
      </p>
      <LegalMarkdown source={source} />
    </LegalScreen>
  );
}
