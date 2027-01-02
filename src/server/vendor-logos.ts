import { vendorLogoUrl } from "@/lib/domain/vendor-avatar";
import { createClient } from "@/lib/supabase/server";

export async function loadVendorLogos(userIds: string[], weddingId?: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return map;
  const supabase = await createClient();

  if (weddingId) {
    const { data, error } = await supabase.rpc("wedding_vendor_logos", { p_wedding_id: weddingId });
    if (!error) {
      for (const row of data ?? []) {
        if (!ids.includes(row.user_id)) continue;
        const url = vendorLogoUrl(row.logo_path);
        if (url) map.set(row.user_id, url);
      }
      if (map.size > 0 || ids.every((id) => (data ?? []).some((row) => row.user_id === id))) return map;
    }
  }

  const { data } = await supabase.from("vendor_profiles").select("user_id, logo_path").in("user_id", ids);
  for (const row of data ?? []) {
    const url = vendorLogoUrl(row.logo_path);
    if (url) map.set(row.user_id, url);
  }
  return map;
}
