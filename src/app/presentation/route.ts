import { readFile } from "node:fs/promises";
import path from "node:path";
import { CONTACT_EMAIL } from "@/lib/contact";

export async function GET() {
  const file = path.join(process.cwd(), "src/content/presentation/index.html");
  const html = (await readFile(file, "utf8")).replaceAll("{{CONTACT_EMAIL}}", CONTACT_EMAIL);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
