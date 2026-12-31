import type { Metadata } from "next";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Confidentialité" };

export default function PrivacyPage() {
  return (
    <LegalScreen title="Confidentialité">
      <p>Ce texte est un emplacement. Il décrira quelles données RINGLINK garde, et pour qui.</p>
    </LegalScreen>
  );
}
