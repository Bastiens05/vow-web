import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { LegalMarkdown } from "@/lib/legal-markdown";

export const metadata: Metadata = { title: "Politique de confidentialité" };
export const revalidate = 3600;

export default function PrivacyPage() {
  const source = readFileSync(join(process.cwd(), "src/content/politique-confidentialite.md"), "utf8");
  return (
    <LegalScreen title="Politique de confidentialité">
      <LegalMarkdown source={source} />
    </LegalScreen>
  );
}
