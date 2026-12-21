import type { Metadata } from "next";
import { MessagesPreview } from "@/components/wedding/messages-preview";

export const metadata: Metadata = {
  title: "Aperçu messages couple",
  description: "Démonstration du fil de messages. Aucune donnée n'est enregistrée.",
};

export default function CoupleMessagesPreviewPage() {
  return <MessagesPreview />;
}
