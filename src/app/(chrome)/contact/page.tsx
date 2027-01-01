import type { Metadata } from "next";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <LegalScreen title="Contact">
      <p>
        Pour une question ou une aide dans l&apos;application, écrivez à <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalScreen>
  );
}
