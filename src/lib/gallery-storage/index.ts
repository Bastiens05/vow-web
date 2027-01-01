import type { SupabaseClient } from "@supabase/supabase-js";
import { r2Configured, type ObjectStore } from "./object-store";
import { createR2Store } from "./r2-store";
import { createLocalStore } from "./local-store";
import { createSupabaseStore } from "./supabase-store";

export function createObjectStore(supabase: SupabaseClient, env: Record<string, string | undefined> = process.env): ObjectStore {
  if (r2Configured(env)) return createR2Store(env);
  if (env.GALLERY_LOCAL_DIR || env.GALLERY_STORAGE === "local") return createLocalStore();
  return createSupabaseStore(supabase);
}

export { r2Configured, r2Endpoint } from "./object-store";
