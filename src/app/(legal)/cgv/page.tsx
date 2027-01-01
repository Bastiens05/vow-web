import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { LegalMarkdown } from "@/lib/legal-markdown";

export const metadata: Metadata = { title: "Conditions générales de vente" };
export const revalidate = 3600;

export default function CgvPage() {
  const source = readFileSync(join(process.cwd(), "src/content/cgv-abonnement.md"), "utf8");
  return (
    <LegalScreen title="Conditions générales de vente et d'abonnement">
      <LegalMarkdown source={source} />
    </LegalScreen>
  );
}
