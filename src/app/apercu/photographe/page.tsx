import type { Metadata } from "next";
import { PhotographerMaquette } from "@/components/vendor/photographer-maquette";

export const metadata: Metadata = {
  title: "Aperçu photographe",
  description: "Maquette de l'espace photographe. Données fictives, rien n'est enregistré.",
};

export default function PhotographerPreviewPage() {
  return <PhotographerMaquette />;
}
