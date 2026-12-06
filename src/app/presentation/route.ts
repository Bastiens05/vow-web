import { readFileSync } from "node:fs";
import { CONTACT_EMAIL } from "@/lib/contact";

const template = readFileSync(new URL("../../content/presentation/index.html", import.meta.url), "utf8");

export function GET() {
  const html = template.replaceAll("{{CONTACT_EMAIL}}", CONTACT_EMAIL);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
