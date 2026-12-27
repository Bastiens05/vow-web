import type { Metadata } from "next";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <LegalScreen title="Mentions légales">
      <p>Ce texte est un emplacement. Les mentions légales définitives seront publiées avant l&apos;ouverture au public.</p>
    </LegalScreen>
  );
}
