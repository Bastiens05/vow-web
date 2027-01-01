import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { uniqueZipName, zipStore } from "@/lib/domain/zip-store";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/session";

function linkClosed(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return Date.parse(expiresAt) < Date.now();
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getSession();
  if (!session) return new NextResponse("Connexion requise", { status: 401 });

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("wedding_members")
    .select("member_role")
    .eq("wedding_id", id)
    .eq("user_id", session.userId)
    .maybeSingle();
  const couple = membership?.member_role === "couple";
  const photoVendor =
    session.profile.role === "vendor" &&
    canAccessPrivateGallery({ couple: false, vendorCategory: session.vendor?.category }) &&
    Boolean(membership);
  if (!couple && !photoVendor) return new NextResponse("Galerie indisponible", { status: 403 });

  const { data: deliveries } = await supabase.from("deliveries").select("id, expires_at").eq("wedding_id", id);
  const openIds = (deliveries ?? []).filter((delivery) => !linkClosed(delivery.expires_at)).map((delivery) => delivery.id);
  if (openIds.length === 0) return new NextResponse("Aucun fichier à télécharger", { status: 404 });

  const { data: files } = await supabase.from("delivery_files").select("*").in("delivery_id", openIds);
  if (!files?.length) return new NextResponse("Aucun fichier à télécharger", { status: 404 });

  const used = new Set<string>();
  const entries = [];
  for (const file of files) {
    const downloaded = await supabase.storage.from("wedding-gallery").download(file.storage_path);
    if (downloaded.error || !downloaded.data) return new NextResponse("Fichier introuvable", { status: 404 });
    const buffer = new Uint8Array(await downloaded.data.arrayBuffer());
    entries.push({ name: uniqueZipName(file.file_name, used), data: buffer });
  }

  const archive = zipStore(entries);
  return new NextResponse(Buffer.from(archive), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="galerie-haute-definition.zip"',
      "Cache-Control": "no-store",
    },
  });
}
