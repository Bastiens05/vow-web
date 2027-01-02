import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import {
  coupleMailDebouncePrefix,
  coupleMailDebouncedEvent,
  coupleMailIdempotencyKey,
  coupleMailOutboxKind,
  coupleNotifyPlan,
  invitationThenPath,
  messageEmailDebounced,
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

type CoupleMailEvent = NotificationEventId | "invitation_sent";

function schemaNotReady(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "42P01" ||
    error.code === "23502" ||
    error.code === "23514" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    /schema cache|does not exist|Could not find|null value in column "user_id"|violates check constraint/i.test(error.message ?? "")
  );
}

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
  try {
    await notifyCoupleEventUnsafe(input);
  } catch (error) {
    console.error("[couple-invite] notification ignorée", {
      event: input.eventType,
      name: error instanceof Error ? error.name : "unknown",
    });
  }
}

async function notifyCoupleEventUnsafe(input: {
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
  try {
    await deliverOutbox();
  } catch (error) {
    console.error("[couple-invite] envoi outbox ignoré", {
      name: error instanceof Error ? error.name : "unknown",
    });
  }
}

export async function recordInvitationMail(input: {
  email: string;
  title: string;
  url: string;
  role: "couple" | "vendor";
  weddingId: string;
  token: string;
  vendorUserId: string;
  partnerOne?: string;
  partnerTwo?: string;
}): Promise<boolean> {
  const admin = serviceClient();
  if (!admin) {
    logMissingServiceRoleOnce("invitation-mail");
    return false;
  }
  const { coupleGreetingName, greetingLine } = await import("@/lib/domain/auth-confirm");
  const greeting = greetingLine(coupleGreetingName(input.partnerOne, input.partnerTwo));
  const body =
    input.role === "vendor"
      ? `${greeting}\nLes mariés vous ouvrent leur espace. Le lien vous y dépose directement.`
      : `${greeting}\nVotre espace mariage est prêt. Le lien vous y dépose directement.`;
  const queued = await enqueueInvitedCoupleMail({
    admin,
    email: input.email,
    eventType: "invitation_sent",
    eventKey: `${input.weddingId}:${input.token}`,
    mail: {
      subject: `Invitation · ${input.title}`,
      heading: greeting,
      body,
      buttonLabel: "Ouvrir mon espace",
    },
    href: input.url,
    weddingId: input.weddingId,
    vendorUserId: input.vendorUserId,
  });
  if (queued === "skipped") return false;
  try {
    await deliverOutbox();
  } catch (error) {
    console.error("[couple-invite] envoi invitation ignoré", {
      name: error instanceof Error ? error.name : "unknown",
    });
  }
  return queued === "queued" || queued === "duplicate";
}

export async function enqueueInvitedCoupleMail(input: {
  admin: NonNullable<ReturnType<typeof serviceClient>>;
  email: string;
  eventType: CoupleMailEvent;
  eventKey: string;
  mail: Mail;
  href: string;
  weddingId: string;
  vendorUserId?: string;
}): Promise<"queued" | "duplicate" | "debounced" | "skipped"> {
  try {
    return await enqueueInvitedCoupleMailUnsafe(input);
  } catch (error) {
    console.error("[couple-invite] file ignorée, migration probablement absente", {
      event: input.eventType,
      name: error instanceof Error ? error.name : "unknown",
    });
    return "skipped";
  }
}

async function enqueueInvitedCoupleMailUnsafe(input: {
  admin: NonNullable<ReturnType<typeof serviceClient>>;
  email: string;
  eventType: CoupleMailEvent;
  eventKey: string;
  mail: Mail;
  href: string;
  weddingId: string;
  vendorUserId?: string;
}): Promise<"queued" | "duplicate" | "debounced" | "skipped"> {
  const email = input.email.trim().toLowerCase();
  if (!email) return "skipped";
  const idempotencyKey = coupleMailIdempotencyKey(input.eventType, input.eventKey, email);
  const kind = coupleMailOutboxKind(input.eventType);

  if (coupleMailDebouncedEvent(input.eventType)) {
    const recent = await input.admin
      .from("mail_outbox")
      .select("created_at")
      .eq("to_email", email)
      .eq("kind", kind)
      .like("idempotency_key" as never, `${coupleMailDebouncePrefix(input.eventType, input.weddingId)}%`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (schemaNotReady(recent.error)) {
      console.info("[couple-invite] migration absente, e-mail invité non enfilé", { event: input.eventType });
      return "skipped";
    }
    const lastSentAt = (recent.data as { created_at?: string | null } | null)?.created_at;
    if (messageEmailDebounced(lastSentAt)) return "debounced";
  }

  const existingOutbox = await input.admin
    .from("mail_outbox")
    .select("id")
    .eq("idempotency_key" as never, idempotencyKey)
    .maybeSingle();
  if (schemaNotReady(existingOutbox.error)) {
    console.info("[couple-invite] migration absente, e-mail invité non enfilé", { event: input.eventType });
    return "skipped";
  }
  if (existingOutbox.data) return "duplicate";

  const profile = (
    await input.admin
      .from("profiles")
      .select("id")
      .ilike("email", email.replace(/[%_\\]/g, "\\$&"))
      .maybeSingle()
  ).data as { id?: string } | null;

  const delivery = await input.admin.from("notification_deliveries" as never).insert({
    user_id: profile?.id ?? null,
    recipient_email: email,
    event_type: input.eventType,
    event_key: input.eventKey,
    template_version: EMAIL_TEMPLATE_VERSION,
    channel: "email",
    status: "pending",
  } as never);
  if (delivery.error?.code === "23505") return "duplicate";
  if (delivery.error && !schemaNotReady(delivery.error)) {
    console.error("[couple-invite] livraison non enregistrée", { event: input.eventType, code: delivery.error.code ?? "unknown" });
  }

  const queued = await input.admin.from("mail_outbox").insert({
    kind,
    to_email: email,
    subject: input.mail.subject.slice(0, 180),
    heading: input.mail.heading.slice(0, 180),
    body: input.mail.body.slice(0, 2000),
    button_label: input.mail.buttonLabel.slice(0, 80),
    button_url: input.href.slice(0, 500),
    idempotency_key: idempotencyKey,
  } as never);
  if (queued.error?.code === "23505") return "duplicate";
  if (schemaNotReady(queued.error)) {
    console.info("[couple-invite] migration absente, e-mail invité non enfilé", { event: input.eventType });
    return "skipped";
  }
  if (queued.error) {
    console.error("[couple-invite] outbox non enregistré", { event: input.eventType, code: queued.error.code ?? "unknown" });
    return "skipped";
  }
  return "queued";
}
