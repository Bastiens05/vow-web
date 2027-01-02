import type { Metadata } from "next";
import "@/styles/maquettes.css";

export const metadata: Metadata = {
  title: "Maquettes",
  robots: { index: false, follow: false, nocache: true },
};

export default function MaquettesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
