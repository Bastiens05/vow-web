"use server";

import { revalidatePath } from "next/cache";
import { PHOTO_AUTH_VERSION, photoAuthFingerprint } from "@/lib/domain/photo-publication";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";
import { notifyUser } from "@/server/notify";

export async function savePhotoChoice(formData: FormData): Promise<void> {
  const session = await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const none = formData.get("none") === "on";
  const site = !none && formData.get("site") === "on";
  const social = !none && formData.get("social") === "on";
  const ads = !none && formData.get("ads") === "on";
  if (!none && !site && !social && !ads) return;
  const supabase = await createClient();
  const { data: vendorMember } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", weddingId)
    .eq("member_role", "vendor")
    .limit(1)
    .maybeSingle();
  const { data: vendor } = vendorMember
    ? await supabase.from("vendor_profiles").select("id").eq("user_id", vendorMember.user_id).maybeSingle()
    : { data: null };
  if (!vendor) return;
  const text = `autorisation ${PHOTO_AUTH_VERSION}`;
  await supabase.from("photo_publication_choices" as never).insert({
    wedding_id: weddingId,
    vendor_id: vendor.id,
    author_id: session.userId,
    usage_site: site,
    usage_social: social,
    usage_ads: ads,
    none_publication: none,
    details: String(formData.get("details") ?? "").slice(0, 1000),
    text_version: PHOTO_AUTH_VERSION,
    text_fingerprint: photoAuthFingerprint(text),
    withdrawn_at: formData.get("withdraw") === "on" ? new Date().toISOString() : null,
  } as never);
  if (formData.get("withdraw") === "on" && vendorMember) {
    await notifyUser({
      userId: vendorMember.user_id,
      weddingId,
      eventType: "document_submitted",
      eventKey: `${weddingId}:photo-withdraw:${session.userId}:${Date.now()}`,
      body: "Une autorisation de publication des photos a été retirée.",
      href: `/mariage/${weddingId}/autorisations`,
    });
  }
  revalidatePath(`/mariage/${weddingId}/autorisations`);
}
