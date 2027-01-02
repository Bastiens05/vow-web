import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { publicSupabaseUrl } from "@/lib/env";

let missingServiceRoleLogged = false;

export function serviceClient() {
  const url = publicSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Journalise une seule fois l'absence de clé service, sans jamais écrire la clé. */
export function logMissingServiceRoleOnce(scope: string) {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) return;
  if (missingServiceRoleLogged) return;
  missingServiceRoleLogged = true;
  console.error(
    `[${scope}] SUPABASE_SERVICE_ROLE_KEY est absente : notifyUser, deliverOutbox et le cycle d'essai restent inactifs.`,
  );
}

export function resetMissingServiceRoleLogForTests() {
  missingServiceRoleLogged = false;
}
