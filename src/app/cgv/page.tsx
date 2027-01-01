import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { fillLegalPlaceholders, legalPlaceholderOpen, withoutUnconfirmedMediator } from "@/lib/legal-config";
import { LegalMarkdown } from "@/lib/legal-markdown";
import { legalAddressLine } from "@/server/legal-address";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default function CgvPage() {
  const raw = withoutUnconfirmedMediator(readFileSync(join(process.cwd(), "src/content/cgv-abonnement.md"), "utf8"));
  const source = fillLegalPlaceholders(raw, legalAddressLine());
  return (
    <LegalScreen title="Conditions générales de vente des abonnements">
      {legalPlaceholderOpen() ? <p className="rl-legal-banner">Version en cours de finalisation</p> : null}
      <LegalMarkdown source={source} />
    </LegalScreen>
  );
}
