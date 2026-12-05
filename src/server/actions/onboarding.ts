"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { tradeCanBeSaved } from "@/lib/domain/categories";
import { GUIDE_COOKIE, type GuideScreen } from "@/lib/domain/onboarding";
import { parseEurosToCents } from "@/lib/domain/price";
import { slugify } from "@/lib/domain/slug";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function saveGuideStep(formData: FormData): Promise<{ error?: string }> {
  const session = await requireSession();
  if (session.profile.role !== "vendor") return { error: "Seuls les prestataires remplissent ce guide." };
  const next = String(formData.get("next") ?? "");
  const finish = formData.get("finish") === "1";
  const skip = formData.get("skip") === "1";
  const jar = await cookies();
  if (finish) {
    jar.set(GUIDE_COOKIE, "done", { path: "/", maxAge: 60 * 60 * 24 * 400, sameSite: "lax" });
    return {};
  }
  if (!skip) {
    const saved = await writeStep(session.userId, session.vendor?.id ?? null, session.vendor?.category ?? null, formData);
    if (saved.error) return saved;
  }
  if (next) jar.set(GUIDE_COOKIE, next, { path: "/", maxAge: 60 * 60 * 24 * 400, sameSite: "lax" });
  revalidatePath("/bienvenue");
  revalidatePath("/espace");
  revalidatePath("/espace/profil");
  return {};
}

async function writeStep(userId: string, vendorId: string | null, currentTrade: string | null, formData: FormData): Promise<{ error?: string }> {
  const step = String(formData.get("step") ?? "");
  const supabase = await createClient();
  const category = String(formData.get("category") ?? "");
  const businessName = String(formData.get("business_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const zone = String(formData.get("zone") ?? "").trim();
  if (!vendorId) {
    if (businessName.length < 2 || !tradeCanBeSaved(category, null)) return {};
    const { error } = await supabase.from("vendor_profiles").insert({
      user_id: userId,
      business_name: businessName,
      slug: `${slugify(businessName)}-${userId.slice(0, 4)}`,
      category,
      city,
      zone,
    });
    return error ? { error: messageFromError(error) } : {};
  }
  const price = step === "tarif" ? parseEurosToCents(String(formData.get("starting_price") ?? "")) : null;
  if (price && !price.ok) return { error: price.error };
  const { error } = await supabase
    .from("vendor_profiles")
    .update({
      ...(step === "metier" && tradeCanBeSaved(category, currentTrade) ? { category } : {}),
      ...(step === "activite" && businessName.length >= 2 ? { business_name: businessName, city, zone } : {}),
      ...(price && price.ok ? { starting_price_cents: price.cents } : {}),
      ...(step === "contact"
        ? {
            contact_email: String(formData.get("contact_email") ?? "").trim().toLowerCase(),
            contact_phone: String(formData.get("contact_phone") ?? "").trim(),
            website: String(formData.get("website") ?? "").trim(),
            instagram: String(formData.get("instagram") ?? "").trim().replace(/^@/, ""),
          }
        : {}),
    })
    .eq("id", vendorId);
  return error ? { error: messageFromError(error) } : {};
}

export async function rememberGuide(screen: GuideScreen | "done") {
  const jar = await cookies();
  jar.set(GUIDE_COOKIE, screen, { path: "/", maxAge: 60 * 60 * 24 * 400, sameSite: "lax" });
}
