import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import {
  coupleMailIdempotencyKey,
  coupleNotifyPlan,
  invitationThenPath,
  messageEmailDebounced,
  messageThreadDebounceKey,
} from "@/lib/domain/couple-notify";
import { EMAIL_TEMPLATE_VERSION } from "@/lib/domain/notification-emails";
import type { NotificationEventId } from "@/lib/domain/notifications";
import { deliverOutbox } from "@/server/product-mail";
import { notifyUser } from "@/server/notify";
import { logMissingServiceRoleOnce, serviceClient } from "@/server/service";

type Client = SupabaseClient<Database>;

type Mail = {
  subject: string;
  heading: string;
  body: string;
  buttonLabel: string;
};

export async function notifyCoupleEvent(input: {
  supabase: Client;
  weddingId: string;
  authorId: string;
  eventType: NotificationEventId;
  eventKey: string;
  mail: Mail;
  memberHref: string;
  memberIds?: string[];
  vendorUserId?: string;
}): Promise<void> {
  const coupleMemberIds =
    input.memberIds ??
    (
      await input.supabase.from("wedding_members").select("user_id").eq("wedding_id", input.weddingId).eq("member_role", "couple")
    ).data?.map((row) => row.user_id) ??
    [];
  const admin = serviceClient();
  const inviteClient = admin ?? input.supabase;
  const { data: inviteRows } = await inviteClient
    .from("invitations")
    .select("email, token")
    .eq("wedding_id", input.weddingId)
    .eq("invited_role", "couple")
    .is("accepted_at", null);
  const plan = coupleNotifyPlan({
    coupleMemberIds,
    pendingInvites: (inviteRows ?? []).map((row) => ({ email: row.email, token: row.token })),
  });

  if (plan.mode === "members") {
    for (const userId of plan.memberIds) {
      const { data: profile } = await input.supabase.from("profiles").select("full_name, email").eq("id", userId).maybeSingle();
      await notifyUser({
        userId,
        authorId: input.authorId,
        weddingId: input.weddingId,
        eventType: input.eventType,
        eventKey: input.eventKey,
        body: input.mail.heading,
        href: input.memberHref,
        email: { to: profile?.email ?? "", ...input.mail },
      });
    }
    return;
  }

  if (plan.mode !== "invites") return;
  if (!admin) {
    logMissingServiceRoleOnce("couple-invite");
    return;
  }

  for (const invite of plan.invites) {
    const href = invitationThenPath(invite.token, input.memberHref);
    await enqueueInvitedCoupleMail({
      admin,
      email: invite.email,
      eventType: input.eventType,
      eventKey: input.eventKey,
      mail: input.mail,
      href,
      weddingId: input.weddingId,
      vendorUserId: input.vendorUserId ?? input.authorId,
    });
  }
  await deliverOutbox();
}

export async function enqueueInvitedCoupleMail(input: {
  admin: NonNullable<ReturnType<typeof serviceClient>>;
  email: string;
  eventType: NotificationEventId;
  eventKey: string;
  mail: Mail;
  href: string;
  weddingId: string;
  vendorUserId: string;
}): Promise<"queued" | "duplicate" | "debounced" | "skipped"> {
  const email = input.email.trim().toLowerCase();
  if (!email) return "skipped";
  const idempotencyKey = coupleMailIdempotencyKey(input.eventType, input.eventKey, email);

  if (input.eventType === "new_message") {
    const debounceKey = messageThreadDebounceKey(input.weddingId, input.vendorUserId, email);
    const recent = await input.admin
      .from("notification_deliveries" as never)
      .select("created_at, status")
      .eq("recipient_email", email)
      .eq("event_type", "new_message")
      .eq("event_key", debounceKey)
      .eq("channel", "email")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const lastSentAt = (recent.data as { created_at?: string | null } | null)?.created_at;
    if (messageEmailDebounced(lastSentAt)) return "debounced";
  }

  const existingOutbox = await input.admin
    .from("mail_outbox")
    .select("id")
    .eq("idempotency_key" as never, idempotencyKey)
    .maybeSingle();
  if (existingOutbox.data) return "duplicate";

  const profile = (
    await input.admin
      .from("profiles")
      .select("id")
      .ilike("email", email.replace(/[%_\\]/g, "\\$&"))
      .maybeSingle()
  ).data as { id?: string } | null;

  const deliveryKey = input.eventType === "new_message"
    ? messageThreadDebounceKey(input.weddingId, input.vendorUserId, email)
    : input.eventKey;

  const delivery = await input.admin.from("notification_deliveries" as never).insert({
    user_id: profile?.id ?? null,
    recipient_email: email,
    event_type: input.eventType,
    event_key: deliveryKey,
    template_version: EMAIL_TEMPLATE_VERSION,
    channel: "email",
    status: "pending",
  } as never);
  if (delivery.error && delivery.error.code !== "23505") {
    console.error("[couple-invite] livraison non enregistrée", { event: input.eventType, code: delivery.error.code ?? "unknown" });
  }
  if (delivery.error?.code === "23505") return "duplicate";

  const queued = await input.admin.from("mail_outbox").insert({
    kind: input.eventType === "new_message" ? "message" : "quote",
    to_email: email,
    subject: input.mail.subject.slice(0, 180),
    heading: input.mail.heading.slice(0, 180),
    body: input.mail.body.slice(0, 2000),
    button_label: input.mail.buttonLabel.slice(0, 80),
    button_url: input.href.slice(0, 500),
    idempotency_key: idempotencyKey,
  } as never);
  if (queued.error?.code === "23505") return "duplicate";
  if (queued.error) {
    console.error("[couple-invite] outbox non enregistré", { event: input.eventType, code: queued.error.code ?? "unknown" });
    return "skipped";
  }
  return "queued";
}
