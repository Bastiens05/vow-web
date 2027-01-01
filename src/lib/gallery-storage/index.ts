import type { SupabaseClient } from "@supabase/supabase-js";
import { r2Configured, type ObjectStore } from "./object-store";
import { createR2Store } from "./r2-store";
import { createSupabaseStore } from "./supabase-store";

export function createObjectStore(supabase: SupabaseClient, env: Record<string, string | undefined> = process.env): ObjectStore {
  if (r2Configured(env)) return createR2Store(env);
  return createSupabaseStore(supabase);
}

export { r2Configured, r2Endpoint } from "./object-store";
