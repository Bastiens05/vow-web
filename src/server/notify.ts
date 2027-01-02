import { emailFooter, EMAIL_TEMPLATE_VERSION } from "@/lib/domain/notification-emails";
import { isNotificationEvent, type NotificationEventId } from "@/lib/domain/notifications";
import { siteUrl } from "@/lib/env";
import { sendEmailResult } from "@/server/mail";
import { logMissingServiceRoleOnce, serviceClient } from "@/server/service";

export async function notifyUser(input: {
  userId: string;
  authorId?: string;
  weddingId?: string | null;
  eventType: NotificationEventId;
  eventKey: string;
  body: string;
  href: string;
  email?: { to: string; subject: string; heading: string; body: string; buttonLabel: string };
}): Promise<void> {
  const admin = serviceClient();
  if (!admin) {
    logMissingServiceRoleOnce("notify");
    return;
  }
  if (!isNotificationEvent(input.eventType)) return;

  if (input.weddingId) {
    const { data: member } = await admin
      .from("wedding_members")
      .select("user_id")
      .eq("wedding_id", input.weddingId)
      .eq("user_id", input.userId)
      .maybeSingle();
    if (!member) return;
  }

  const [{ data: profile }, { data: pref }] = await Promise.all([
    admin.from("profiles").select("notify_in_app, notify_email, email").eq("id", input.userId).maybeSingle(),
    admin
      .from("notification_preferences" as never)
      .select("in_app, email")
      .eq("user_id", input.userId)
      .eq("event_type", input.eventType)
      .maybeSingle(),
  ]);
  const prefRow = pref as { in_app?: boolean; email?: boolean } | null;
  const inApp = (profile?.notify_in_app ?? true) && (prefRow?.in_app ?? true);
  const emailOn = (profile?.notify_email ?? true) && (prefRow?.email ?? true);
  const locked = input.eventType === "trial" || input.eventType === "billing" || input.eventType === "beta_feedback";

  if (inApp && input.weddingId) {
    await admin.from("wedding_notifications").insert({
      wedding_id: input.weddingId,
      author_id: input.authorId ?? input.userId,
      kind: input.eventType,
      body: input.body,
      recipient_user_id: input.userId,
    } as never);
    await admin.from("notification_deliveries" as never).upsert(
      {
        user_id: input.userId,
        event_type: input.eventType,
        event_key: input.eventKey,
        template_version: EMAIL_TEMPLATE_VERSION,
        channel: "in_app",
        status: "stored",
      } as never,
      { onConflict: "user_id,event_type,event_key,channel" },
    );
  }

  const to = input.email?.to || profile?.email;
  if ((emailOn || locked) && input.email && to) {
    const existing = await admin
      .from("notification_deliveries" as never)
      .select("status")
      .eq("user_id", input.userId)
      .eq("event_type", input.eventType)
      .eq("event_key", input.eventKey)
      .eq("channel", "email")
      .maybeSingle();
    const existingStatus = (existing.data as { status?: string | null } | null)?.status;
    if (existingStatus === "sent" || existingStatus === "delivered" || existingStatus === "pending") return;
    const claimed = await admin.from("notification_deliveries" as never).upsert(
      {
        user_id: input.userId,
        event_type: input.eventType,
        event_key: input.eventKey,
        template_version: EMAIL_TEMPLATE_VERSION,
        channel: "email",
        status: "pending",
      } as never,
      { onConflict: "user_id,event_type,event_key,channel", ignoreDuplicates: true },
    );
    if (claimed.error) return;
    const settingsUrl = `${siteUrl()}/reglages?v=notifications`;
    const sent = await sendEmailResult({
      to,
      subject: input.email.subject,
      heading: input.email.heading,
      body: `${input.email.body}\n\n${emailFooter(settingsUrl)}`,
      buttonLabel: input.email.buttonLabel,
      buttonUrl: input.href,
    });
    const delivered = Boolean(sent.ok && sent.id);
    if (!delivered) {
      console.info("[notify] e-mail non envoyé", { event: input.eventType, reason: "provider_or_flag" });
    }
    const recorded = await admin
      .from("notification_deliveries" as never)
      .update({
        status: delivered ? "sent" : "failed",
        provider_message_id: delivered ? sent.id : null,
      } as never)
      .eq("user_id", input.userId)
      .eq("event_type", input.eventType)
      .eq("event_key", input.eventKey)
      .eq("channel", "email");
    if (recorded.error) {
      await admin
        .from("notification_deliveries" as never)
        .update({ status: delivered ? "sent" : "failed" } as never)
        .eq("user_id", input.userId)
        .eq("event_type", input.eventType)
        .eq("event_key", input.eventKey)
        .eq("channel", "email");
    }
  } else if (input.email && !emailOn) {
    console.info("[notify] e-mail ignoré selon les préférences", { event: input.eventType });
  }
}
