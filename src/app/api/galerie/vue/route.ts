import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { recordGalleryActivity } from "@/server/gallery-activity";
import { loadGuestGallery } from "@/server/gallery-guest";
import { getSession } from "@/server/session";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const body = (await request.json()) as { weddingId?: string; id?: string; invite?: string };
  const photoId = String(body.id ?? "");
  const invite = String(body.invite ?? "");
  if (!photoId) return NextResponse.json({ error: "Photo manquante." }, { status: 400 });

  if (invite) {
    const opened = await loadGuestGallery(invite);
    if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: opened.status });
    await recordGalleryActivity({ weddingId: opened.weddingId, kind: "view", actor: "Invité", photoId });
    return NextResponse.json({ ok: true });
  }

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  const couple = space.actingAsCouple || space.role === "couple";
  if (!canAccessPrivateGallery({ couple, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  if (!couple) return NextResponse.json({ ok: true, skipped: true });
  await recordGalleryActivity({
    weddingId,
    kind: "view",
    actor: session.profile.full_name || "Couple",
    photoId,
  });
  return NextResponse.json({ ok: true });
}
