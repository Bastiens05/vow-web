import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalTitle, renderLegalMarkdown } from "@/lib/legal-markdown";

const markdown = readFileSync(path.join(process.cwd(), "src/content/legal/confidentialite-beta.md"), "utf8");
const title = legalTitle(markdown);

export const metadata: Metadata = {
  title: { absolute: `${title} · Ringlink` },
  openGraph: { title, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, images: ["/og.png"] },
};

export default function PrivacyPage() {
  return <LegalPage title={title}>{renderLegalMarkdown(markdown)}</LegalPage>;
}
