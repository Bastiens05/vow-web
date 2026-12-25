import { NextResponse } from "next/server";
import { canReadVendorVaultFile } from "@/lib/domain/vault-access";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return new NextResponse("Authentification requise", { status: 401 });
  const { data: file } = await supabase.from("vendor_vault_files").select("id, vendor_id, storage_path, file_name").eq("id", id).maybeSingle();
  if (!file) return new NextResponse("Introuvable", { status: 404 });
  const { data: owner } = await supabase.from("vendor_profiles").select("user_id").eq("id", file.vendor_id).maybeSingle();
  const { data: shares } = await supabase.from("vendor_vault_shares").select("wedding_id, recipient_user_id").eq("file_id", file.id);
  const weddingIds = [...new Set((shares ?? []).map((share) => share.wedding_id))];
  const coupleWeddings = new Set<string>();
  if (weddingIds.length > 0) {
    const { data: memberships } = await supabase
      .from("wedding_members")
      .select("wedding_id")
      .eq("user_id", userData.user.id)
      .eq("member_role", "couple")
      .in("wedding_id", weddingIds);
    for (const row of memberships ?? []) coupleWeddings.add(row.wedding_id);
  }
  const allowed = canReadVendorVaultFile({
    viewerId: userData.user.id,
    ownerUserId: owner?.user_id ?? null,
    viewerIsCoupleOf: (weddingId) => coupleWeddings.has(weddingId),
    shares: (shares ?? []).map((share) => ({ weddingId: share.wedding_id, recipientUserId: share.recipient_user_id })),
  });
  if (!allowed) return new NextResponse("Introuvable", { status: 404 });
  const download = new URL(_request.url).searchParams.get("download") === "1";
  const signed = await supabase.storage.from("wedding-documents").createSignedUrl(file.storage_path, 60, download ? { download: file.file_name } : undefined);
  if (signed.error || !signed.data) return new NextResponse("Fichier indisponible", { status: 404 });
  return NextResponse.redirect(signed.data.signedUrl);
}
