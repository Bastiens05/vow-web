import type { Viewport } from "next";
import { Jost } from "next/font/google";
import "./ringlink.css";

const jost = Jost({
  subsets: ["latin"],
  weight: ["200", "300"],
  display: "swap",
  variable: "--font-ringlink",
});

export const viewport: Viewport = {
  themeColor: "#F4F5F7",
  colorScheme: "light",
};

export default function RinglinkLayout({ children }: { children: React.ReactNode }) {
  return <div className={jost.variable}>{children}</div>;
}
