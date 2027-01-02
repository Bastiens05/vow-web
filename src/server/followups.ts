import {
  defaultFollowupSettings,
  followupCanSend,
  isFollowupKind,
  type FollowupKind,
  type FollowupSetting,
} from "@/lib/domain/followups";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { deliverOutbox } from "@/server/product-mail";
import { requireSession } from "@/server/session";
import { serviceClient } from "@/server/service";

export async function loadFollowupSettings(): Promise<FollowupSetting[]> {
  const session = await requireSession();
  const defaults = defaultFollowupSettings();
  if (!session.vendor) return defaults;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendor_followup_settings" as never)
    .select("kind, enabled, delay_days, subject, body, confirmed_at")
    .eq("vendor_id", session.vendor.id);
  if (error || !data) return defaults;
  const rows = data as { kind: string; enabled: boolean; delay_days: number; subject: string; body: string; confirmed_at: string | null }[];
  return defaults.map((item) => {
    const found = rows.find((row) => row.kind === item.kind);
    if (!found) return item;
    return {
      kind: item.kind,
      enabled: found.enabled,
      delayDays: found.delay_days,
      subject: found.subject,
      body: found.body,
      confirmedAt: found.confirmed_at,
    };
  });
}

export async function saveFollowupSetting(input: {
  kind: string;
  enabled: boolean;
  delayDays: number;
  subject: string;
  body: string;
  confirmSend: boolean;
}) {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  if (!isFollowupKind(input.kind)) return { error: "Relance inconnue." };
  if (input.enabled && !input.confirmSend) {
    return { error: "Cochez la validation avant d'activer l'envoi." };
  }
  const delayDays = Math.min(90, Math.max(0, Math.round(input.delayDays)));
  const subject = input.subject.trim();
  const body = input.body.trim();
  if (subject.length < 2 || body.length < 2) return { error: "Le texte de la relance est trop court." };
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_followup_settings" as never).upsert({
    vendor_id: session.vendor.id,
    kind: input.kind,
    enabled: input.enabled,
    delay_days: delayDays,
    subject,
    body,
    confirmed_at: input.enabled ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  } as never);
  if (error) return { error: "Les réglages n'ont pas pu être enregistrés." };
  return { success: input.enabled ? "Relance activée. Les envois partiront selon le délai choisi." : "Relance désactivée." };
}

export async function weddingFollowupLog(weddingId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("vendor_followup_sends" as never)
    .select("id, kind, to_email, subject, status, created_at")
    .eq("wedding_id", weddingId)
    .order("created_at", { ascending: false });
  return (data ?? []) as { id: string; kind: FollowupKind; to_email: string; subject: string; status: string; created_at: string }[];
}

export async function runDueFollowups(): Promise<{ queued: number; mailed: number }> {
  const admin = serviceClient();
  if (!admin) return { queued: 0, mailed: 0 };
  const { data, error } = await admin.rpc("run_vendor_followups" as never, { p_site: siteUrl() } as never);
  if (error) return { queued: 0, mailed: 0 };
  const mailed = await deliverOutbox();
  return { queued: Number(data ?? 0), mailed };
}

export function settingReady(setting: FollowupSetting): boolean {
  return followupCanSend(setting);
}
