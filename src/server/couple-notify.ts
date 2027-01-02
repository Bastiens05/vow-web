import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { coupleNotifyPlan, invitationThenPath } from "@/lib/domain/couple-notify";
import type { NotificationEventId } from "@/lib/domain/notifications";
import { sendEmailResult } from "@/server/mail";
import { notifyUser } from "@/server/notify";
import { serviceClient } from "@/server/service";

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
}): Promise<void> {
  const coupleMemberIds =
    input.memberIds ??
    (
      await input.supabase.from("wedding_members").select("user_id").eq("wedding_id", input.weddingId).eq("member_role", "couple")
    ).data?.map((row) => row.user_id) ??
    [];
  const { data: inviteRows } = await input.supabase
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
  const admin = serviceClient();
  for (const invite of plan.invites) {
    const href = invitationThenPath(invite.token, input.memberHref);
    const profile = admin
      ? (
          await admin
            .from("profiles")
            .select("id, email, full_name")
            .ilike("email", invite.email.replace(/[%_\\]/g, "\\$&"))
            .maybeSingle()
        ).data
      : null;
    if (profile?.id) {
      await notifyUser({
        userId: profile.id,
        authorId: input.authorId,
        weddingId: input.weddingId,
        eventType: input.eventType,
        eventKey: input.eventKey,
        body: input.mail.heading,
        href,
        email: { to: invite.email, ...input.mail },
      });
      continue;
    }
    await sendEmailResult({
      to: invite.email,
      ...input.mail,
      buttonUrl: href,
    });
  }
}
