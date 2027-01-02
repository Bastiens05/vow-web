import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { LegalMarkdown } from "@/lib/legal-markdown";

export const metadata: Metadata = { title: "Charte du programme testeurs" };
export const revalidate = 3600;

export default function TesterCharterPage() {
  const source = readFileSync(join(process.cwd(), "src/content/programme-testeurs.md"), "utf8");
  const charter = source.split("## 2. Note RGPD")[0] ?? source;
  return (
    <LegalScreen title="Charte du programme testeurs">
      <LegalMarkdown source={charter} />
    </LegalScreen>
  );
}
