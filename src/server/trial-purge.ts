import { createObjectStore } from "@/lib/gallery-storage";
import {
  purgeEligible,
  purgeJobEnabled,
  purgeMailConfigured,
  purgeWarningsDelivered,
  warningKind,
  type PurgeCandidate,
  type PurgeWarningProof,
} from "@/lib/domain/trial-purge";
import { notificationEmails } from "@/lib/domain/notification-emails";
import { formatLongDate } from "@/lib/domain/format";
import { trialDaysLeft, trialPhase, readonlyUntil } from "@/lib/domain/trial-lifecycle";
import { notifyUser } from "@/server/notify";
import { serviceClient } from "@/server/service";

type BillingRow = {
  vendor_id: string;
  status: string;
  trial_ends_at: string;
  trial_started_at: string | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  comped: boolean | null;
};

export async function runTrialLifecycle(now = new Date()): Promise<{ warned: number; purged: number; skipped: number }> {
  const admin = serviceClient();
  if (!admin) return { warned: 0, purged: 0, skipped: 0 };

  const { data: bills } = await admin
    .from("vendor_billing")
    .select("vendor_id, status, trial_ends_at, trial_started_at, stripe_subscription_id, stripe_customer_id, comped");
  let warned = 0;
  let purged = 0;
  let skipped = 0;

  for (const bill of (bills ?? []) as BillingRow[]) {
    const { data: vendor } = await admin
      .from("vendor_profiles")
      .select("id, user_id, is_internal")
      .eq("id", bill.vendor_id)
      .maybeSingle();
    if (!vendor) continue;
    const [{ data: profile }, { data: adminRow }] = await Promise.all([
      admin.from("profiles").select("id, role, email, full_name, is_internal").eq("id", vendor.user_id).maybeSingle(),
      admin.from("admins").select("user_id").eq("user_id", vendor.user_id).maybeSingle(),
    ]);
    if (!profile || profile.role !== "vendor") {
      skipped += 1;
      continue;
    }

    const firstName = (profile.full_name || "Bonjour").split(" ")[0] || "Bonjour";
    const daysLeft = trialDaysLeft(bill.trial_started_at, bill.trial_ends_at, now);
    const phase = trialPhase({ status: bill.status, trialEndsAt: bill.trial_ends_at, now });
    if (phase === "trial" && daysLeft === 3) {
      warned += await sendOnce(admin, bill.vendor_id, "trial_j3", profile.id, vendor.id, firstName, bill, "trial");
    }
    if (phase === "trial" && daysLeft === 1) {
      warned += await sendOnce(admin, bill.vendor_id, "trial_j1", profile.id, vendor.id, firstName, bill, "trial");
    }
    if ((phase === "readonly" || phase === "purged_window") && bill.trial_started_at) {
      const ends = new Date(bill.trial_ends_at).getTime();
      if (now.getTime() >= ends && now.getTime() < ends + 86_400_000) {
        warned += await sendOnce(admin, bill.vendor_id, "trial_j0", profile.id, vendor.id, firstName, bill, "trial");
      }
      const warn = warningKind(bill.trial_ends_at, now);
      if (warn) {
        warned += await sendOnce(admin, bill.vendor_id, warn, profile.id, vendor.id, firstName, bill, "trial");
      }
    }

    const candidate: PurgeCandidate = {
      vendorId: vendor.id,
      userId: vendor.user_id,
      role: profile.role,
      trialStartedAt: bill.trial_started_at,
      trialEndsAt: bill.trial_ends_at,
      status: bill.status,
      stripeSubscriptionId: bill.stripe_subscription_id,
      stripeCustomerId: bill.stripe_customer_id,
      hadPaidSubscription: Boolean(bill.stripe_subscription_id) || bill.status === "active",
      isAdmin: Boolean(adminRow),
      isInternal: Boolean((profile as { is_internal?: boolean }).is_internal || (vendor as { is_internal?: boolean }).is_internal),
      comped: Boolean(bill.comped),
    };
    const decision = purgeEligible(candidate, now);
    if (!decision.ok) {
      skipped += 1;
      continue;
    }
    if (!purgeJobEnabled()) {
      console.info("[trial-purge] eligible but FEATURE_TRIAL_PURGE is off", { vendorId: vendor.id });
      skipped += 1;
      continue;
    }
    if (!purgeMailConfigured()) {
      console.info("[trial-purge] skip: RESEND_API_KEY or EMAIL_FROM missing", { vendorId: vendor.id });
      skipped += 1;
      continue;
    }
    const proofs = await loadPurgeWarningProofs(admin, vendor.user_id, vendor.id);
    if (!proofs) {
      console.info("[trial-purge] skip: warning delivery proof unavailable", { vendorId: vendor.id });
      skipped += 1;
      continue;
    }
    const warnings = purgeWarningsDelivered(proofs);
    if (!warnings.ok) {
      console.info("[trial-purge] skip: warning email not sent", { vendorId: vendor.id, reason: warnings.reason });
      skipped += 1;
      continue;
    }
    const deleted = await purgeVendorAccount(admin, vendor.id, vendor.user_id, profile.email, bill);
    if (deleted) purged += 1;
  }

  return { warned, purged, skipped };
}

async function sendOnce(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  vendorId: string,
  kind: string,
  userId: string,
  weddingVendorId: string,
  firstName: string,
  bill: BillingRow,
  eventType: "trial",
): Promise<number> {
  const alreadySent = await warningEmailSent(admin, userId, vendorId, kind);
  if (alreadySent) return 0;
  const inserted = await admin.from("trial_lifecycle_sends" as never).insert({ vendor_id: vendorId, kind } as never);
  if (inserted.error && inserted.error.code !== "23505") return 0;
  const limit = formatLongDate(readonlyUntil(bill.trial_ends_at).toISOString().slice(0, 10));
  const mail =
    kind === "trial_j3"
      ? notificationEmails.trialJ3({ firstName, date: formatLongDate(bill.trial_ends_at.slice(0, 10)) })
      : kind === "trial_j0"
        ? notificationEmails.trialJ0({ firstName, limit })
        : kind === "purge_j7"
          ? notificationEmails.purgeWarning({ firstName, days: 7, limit })
          : kind === "purge_j1"
            ? notificationEmails.purgeWarning({ firstName, days: 1, limit })
            : notificationEmails.trialJ3({ firstName, date: formatLongDate(bill.trial_ends_at.slice(0, 10)) });
  await notifyUser({
    userId,
    eventType,
    eventKey: `${vendorId}:${kind}`,
    body: mail.heading,
    href: kind.startsWith("purge") ? "/api/compte/export" : "/abonnement",
    email: { to: "", ...mail },
  });
  void weddingVendorId;
  return 1;
}

async function warningEmailSent(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  userId: string,
  vendorId: string,
  kind: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("notification_deliveries" as never)
    .select("status, provider_message_id")
    .eq("user_id", userId)
    .eq("event_type", "trial")
    .eq("event_key", `${vendorId}:${kind}`)
    .eq("channel", "email")
    .maybeSingle();
  if (error) {
    const fallback = await admin
      .from("notification_deliveries" as never)
      .select("status")
      .eq("user_id", userId)
      .eq("event_type", "trial")
      .eq("event_key", `${vendorId}:${kind}`)
      .eq("channel", "email")
      .maybeSingle();
    return (fallback.data as { status?: string | null } | null)?.status === "sent";
  }
  if (!data) return false;
  const row = data as { status?: string | null; provider_message_id?: string | null };
  return row.status === "sent" && Boolean(row.provider_message_id?.trim());
}

async function loadPurgeWarningProofs(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  userId: string,
  vendorId: string,
): Promise<PurgeWarningProof[] | null> {
  const { data, error } = await admin
    .from("notification_deliveries" as never)
    .select("event_key, status, provider_message_id")
    .eq("user_id", userId)
    .eq("event_type", "trial")
    .eq("channel", "email")
    .in("event_key", [`${vendorId}:purge_j7`, `${vendorId}:purge_j1`]);
  if (error) return null;
  return ((data ?? []) as { event_key: string; status: string | null; provider_message_id: string | null }[]).flatMap((row) => {
    const kind = row.event_key.endsWith(":purge_j7") ? "purge_j7" : row.event_key.endsWith(":purge_j1") ? "purge_j1" : null;
    if (!kind) return [];
    return [{ kind, status: row.status, providerMessageId: row.provider_message_id }];
  });
}

async function purgeVendorAccount(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  vendorId: string,
  userId: string,
  email: string | null,
  bill: BillingRow,
): Promise<boolean> {
  const { data: existing } = await admin.from("admin_purge_log" as never).select("id").eq("vendor_id", vendorId).maybeSingle();
  if (existing) return false;

  const { data: memberships } = await admin.from("wedding_members").select("wedding_id").eq("user_id", userId).eq("member_role", "vendor");
  const weddingIds = (memberships ?? []).map((row) => row.wedding_id);
  let photosDeleted = 0;
  const store = createObjectStore(admin);
  for (const weddingId of weddingIds) {
    const prefix = `vendor/${vendorId}/wedding/${weddingId}/`;
    const keys = await store.list(prefix);
    if (keys.length > 0) {
      await store.delete(keys);
      photosDeleted += keys.length;
    }
    const alt = await store.list(`${weddingId}/`);
    if (alt.length > 0) {
      await store.delete(alt);
      photosDeleted += alt.length;
    }
  }

  await admin.from("wedding_members").delete().eq("user_id", userId).eq("member_role", "vendor");
  await admin.from("vendor_profiles").delete().eq("id", vendorId);
  await admin.auth.admin.deleteUser(userId);

  await admin.from("admin_purge_log" as never).insert({
    vendor_id: vendorId,
    vendor_user_id: userId,
    email,
    trial_started_at: bill.trial_started_at,
    trial_ends_at: bill.trial_ends_at,
    photos_deleted: photosDeleted,
    detail: "Purge essai après 30 jours d'accès limité. Compte couple non touché.",
  } as never);
  return true;
}
