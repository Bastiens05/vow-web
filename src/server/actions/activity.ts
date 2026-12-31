"use server";

import { revalidatePath } from "next/cache";
import { readActivityProfile } from "@/lib/domain/activity-profile";
import { saveActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export async function saveVendorActivity(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return;
  const profile = readActivityProfile({
    legalStatus: String(formData.get("legal_status") ?? ""),
    urssafNature: String(formData.get("urssaf_nature") ?? ""),
    vatFranchise: String(formData.get("vat_franchise") ?? ""),
    hasAccountant: String(formData.get("has_accountant") ?? ""),
  });
  if (!profile) return;
  await saveActivityProfile(session.vendor.id, profile);
  revalidatePath("/comptabilite");
  revalidatePath("/urssaf");
  revalidatePath("/reglages");
}
