import { NextResponse } from "next/server";
import { loadGuestGallery } from "@/server/gallery-guest";
import { saveGalleryCatalog } from "@/server/gallery-catalog";
import { serviceClient } from "@/server/service";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    token?: string;
    name?: string;
    underFifteen?: boolean;
    person?: boolean;
    parent?: boolean;
    refused?: boolean;
  };
  const token = String(body.token ?? "");
  const opened = await loadGuestGallery(token);
  if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: opened.status });
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (!body.refused && !name) return NextResponse.json({ error: "Indiquez un prénom." }, { status: 400 });
  const underFifteen = Boolean(body.underFifteen);
  if (!body.refused && underFifteen && !(body.person && body.parent)) {
    return NextResponse.json({ error: "Avant 15 ans, l'enfant et un parent doivent consentir." }, { status: 400 });
  }
  if (!body.refused && !underFifteen && !body.person) {
    return NextResponse.json({ error: "Le consentement de la personne est requis." }, { status: 400 });
  }
  if (!body.refused) {
    opened.catalog.faces.consents.push({
      id: crypto.randomUUID(),
      name,
      underFifteen,
      personAt: body.person ? new Date().toISOString() : null,
      parentAt: body.parent ? new Date().toISOString() : null,
    });
    const admin = serviceClient();
    await saveGalleryCatalog(opened.weddingId, opened.catalog, { client: admin ?? undefined });
  }
  return NextResponse.json({ ok: true });
}
