import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: file } = await supabase.from("delivery_files").select("*").eq("id", id).maybeSingle();
  if (!file) return new NextResponse("Introuvable", { status: 404 });
  const { data: delivery } = await supabase.from("deliveries").select("expires_at, wedding_id").eq("id", file.delivery_id).maybeSingle();
  if (!delivery) return new NextResponse("Introuvable", { status: 404 });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new NextResponse("Connexion requise", { status: 401 });
  const { data: membership } = await supabase
    .from("wedding_members")
    .select("member_role")
    .eq("wedding_id", delivery.wedding_id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  const { data: vendor } = await supabase.from("vendor_profiles").select("category").eq("user_id", auth.user.id).maybeSingle();
  const couple = membership?.member_role === "couple";
  if (!couple && vendor?.category !== "photographer") return new NextResponse("Galerie indisponible", { status: 403 });
  if (delivery?.expires_at && new Date(delivery.expires_at).getTime() < Date.now()) {
    return new NextResponse("Ce lien a expiré.", { status: 410 });
  }
  const signed = await supabase.storage.from("wedding-gallery").createSignedUrl(file.storage_path, 120, {
    download: file.file_name,
  });
  if (signed.error || !signed.data?.signedUrl) return new NextResponse("Introuvable", { status: 404 });
  return NextResponse.redirect(signed.data.signedUrl);
}
