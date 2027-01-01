import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { LegalMarkdown } from "@/lib/legal-markdown";

export const metadata: Metadata = { title: "Accord de sous-traitance" };
export const revalidate = 3600;

export default function SousTraitancePage() {
  const source = readFileSync(join(process.cwd(), "src/content/dpa-article-28.md"), "utf8");
  return (
    <LegalScreen title="Contrat de sous-traitance des données personnelles">
      <LegalMarkdown source={source} />
    </LegalScreen>
  );
}
