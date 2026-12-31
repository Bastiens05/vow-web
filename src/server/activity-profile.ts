import type { ActivityProfile } from "@/lib/domain/activity-profile";
import { isLegalStatus } from "@/lib/domain/activity-profile";
import { isUrssafNature } from "@/lib/domain/urssaf";
import { createClient } from "@/lib/supabase/server";

export async function loadActivityProfile(vendorId: string): Promise<ActivityProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("vendor_activity").select("*").eq("vendor_id", vendorId).maybeSingle();
  if (!data || !isLegalStatus(data.legal_status) || !isUrssafNature(data.urssaf_nature)) return null;
  return {
    legalStatus: data.legal_status,
    urssafNature: data.urssaf_nature,
    vatFranchise: data.vat_franchise,
    hasAccountant: data.has_accountant,
  };
}

export async function saveActivityProfile(vendorId: string, profile: ActivityProfile): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_activity").upsert({
    vendor_id: vendorId,
    legal_status: profile.legalStatus,
    urssaf_nature: profile.urssafNature,
    vat_franchise: profile.vatFranchise,
    has_accountant: profile.hasAccountant,
    updated_at: new Date().toISOString(),
  });
  return error ? error.message : null;
}
