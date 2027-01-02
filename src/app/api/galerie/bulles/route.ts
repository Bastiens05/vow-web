import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { faceBubblesEnabled } from "@/lib/domain/gallery-state";
import { loadGalleryCatalog, saveGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as {
    weddingId?: string;
    joint?: boolean;
    consent?: { name?: string; underFifteen?: boolean; person?: boolean; parent?: boolean };
    designation?: { photoId?: string; consentId?: string; x?: number; y?: number };
  };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  const couple = space.actingAsCouple || space.role === "couple";
  const photographer = !couple && space.session.vendor?.category === "photographer";
  if (!canAccessPrivateGallery({ couple, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const catalog = await loadGalleryCatalog(weddingId);
  if (body.joint) catalog.faces.jointAcceptedAt = new Date().toISOString();
  if (body.consent?.name && (couple || photographer)) {
    const underFifteen = Boolean(body.consent.underFifteen);
    if (underFifteen && !(body.consent.person && body.consent.parent)) {
      return NextResponse.json({ error: "Avant 15 ans, l'enfant et un parent doivent consentir." }, { status: 400 });
    }
    if (!underFifteen && !body.consent.person) {
      return NextResponse.json({ error: "Le consentement de la personne est requis." }, { status: 400 });
    }
    catalog.faces.consents.push({
      id: crypto.randomUUID(),
      name: body.consent.name.slice(0, 80),
      underFifteen,
      personAt: body.consent.person ? new Date().toISOString() : null,
      parentAt: body.consent.parent ? new Date().toISOString() : null,
    });
  }
  if (body.designation?.photoId && body.designation.consentId && photographer) {
    if (!catalog.faces.jointAcceptedAt) {
      return NextResponse.json({ error: "L'accord de responsabilité conjointe est requis." }, { status: 400 });
    }
    const consent = catalog.faces.consents.find((item) => item.id === body.designation?.consentId);
    if (!consent?.personAt || (consent.underFifteen && !consent.parentAt)) {
      return NextResponse.json({ error: "Désignez seulement une personne consentante." }, { status: 400 });
    }
    catalog.faces.designations.push({
      id: crypto.randomUUID(),
      photoId: body.designation.photoId,
      consentId: body.designation.consentId,
      x: Number(body.designation.x ?? 0.5),
      y: Number(body.designation.y ?? 0.5),
    });
  }
  await saveGalleryCatalog(weddingId, catalog, { vendorId: space.session.vendor?.id });
  return NextResponse.json({
    ok: true,
    analysis: faceBubblesEnabled() ? "stub" : "off",
    faces: catalog.faces,
  });
}
