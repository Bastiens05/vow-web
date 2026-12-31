import type { Metadata } from "next";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Conditions" };

export default function TermsPage() {
  return (
    <LegalScreen title="Conditions d'utilisation">
      <p>Ce texte est un emplacement. Les conditions définitives seront publiées avant l&apos;ouverture au public.</p>
    </LegalScreen>
  );
}
