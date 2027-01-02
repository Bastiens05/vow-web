import { wrapReadOnlyClient } from "@/lib/supabase/read-only-client";
import { createClient as createRawClient } from "@/lib/supabase/raw-server";
import { rawVendorWritesBlocked } from "@/server/vendor-write-guard";

export async function createClient() {
  const client = await createRawClient();
  return wrapReadOnlyClient(client, rawVendorWritesBlocked);
}
