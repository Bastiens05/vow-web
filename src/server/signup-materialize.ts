import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { slugify } from "@/lib/domain/slug";
import { coupleIntentReady, vendorIntentReady, type SignupIntent } from "@/lib/domain/signup-intent";

type Client = SupabaseClient<Database>;

export async function materializeSignup(supabase: Client, userId: string, intent: SignupIntent): Promise<void> {
  if (intent.role === "vendor" && vendorIntentReady(intent) && intent.category) {
    const { data: existing } = await supabase.from("vendor_profiles").select("id").eq("user_id", userId).maybeSingle();
    if (!existing) {
      const slug = `${slugify(intent.businessName)}-${userId.slice(0, 4)}`;
      await supabase.from("vendor_profiles").insert({
        user_id: userId,
        business_name: intent.businessName,
        slug,
        category: intent.category,
        city: intent.city,
        contact_phone: intent.phone,
        website: intent.website,
        instagram: intent.instagram,
        weddings_per_year: intent.weddingsPerYear,
      });
    }
    if (intent.plan) {
      await supabase.rpc("set_intended_vendor_plan", { p_plan: intent.plan });
    }
    if (intent.referralCode) {
      await supabase.rpc("claim_referral_code", { p_code: intent.referralCode });
    }
    if (intent.activity) {
      const { data: vendor } = await supabase.from("vendor_profiles").select("id").eq("user_id", userId).maybeSingle();
      if (vendor) {
        await supabase.from("vendor_activity").upsert({
          vendor_id: vendor.id,
          legal_status: intent.activity.legalStatus,
          urssaf_nature: intent.activity.urssafNature,
          vat_franchise: intent.activity.vatFranchise,
          has_accountant: intent.activity.hasAccountant,
        });
        await supabase.from("vendor_billing_identity").upsert(
          {
            vendor_id: vendor.id,
            siret: intent.siret,
            vat_exempt: intent.activity.vatFranchise,
            legal_name: intent.fullName,
            mediator_name: intent.mediatorName,
            mediator_website: intent.mediatorWebsite,
          } as never,
          { onConflict: "vendor_id" },
        );
      }
    }
  }

  if (intent.role === "couple" && coupleIntentReady(intent)) {
    await supabase.rpc("create_couple_wedding", {
      p_partner_one: intent.partnerOne,
      p_partner_two: intent.partnerTwo,
      p_wedding_date: intent.weddingDate,
      p_city: intent.city,
      p_partner_one_last: intent.partnerOneLast,
      p_partner_two_last: intent.partnerTwoLast,
    });
  }

}
