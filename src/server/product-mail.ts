import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { siteUrl } from "@/lib/env";
import { parseEmailFrom } from "@/lib/domain/email-from";
import { parseCoupleMailIdempotencyKey } from "@/lib/domain/couple-notify";
import { sendEmail, sendEmailResult } from "@/server/mail";
import { buildInvitationConfirmUrl } from "@/server/invitation-link";
import { logMissingServiceRoleOnce, serviceClient } from "@/server/service";

type Client = SupabaseClient<Database>;

export async function deliverOutbox(): Promise<number> {
  const admin = serviceClient();
  if (!admin) {
    logMissingServiceRoleOnce("deliverOutbox");
    return 0;
  }
  if (!process.env.RESEND_API_KEY || !parseEmailFrom(process.env.EMAIL_FROM)) return 0;
  await admin.rpc("enqueue_product_mail", { p_site: siteUrl() });
  const { data } = await admin.rpc("claim_mail_outbox");
  const rows = data ?? [];
  await Promise.all(rows.map((row) => sendOutbox(admin, row)));
  return rows.length;
}

async function sendOutbox(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  row: {
    id: string;
    to_email: string;
    subject: string;
    heading: string;
    body: string;
    button_label: string;
    button_url: string;
    unsubscribe_token: string | null;
    idempotency_key?: string | null;
  },
) {
  const unsubscribeUrl = row.unsubscribe_token
    ? `${siteUrl()}/desabonnement/${row.unsubscribe_token}`
    : undefined;
  const sent = await sendEmailResult({
    to: row.to_email,
    subject: row.subject,
    heading: row.heading,
    body: row.body,
    buttonLabel: row.button_label,
    buttonUrl: row.button_url,
    unsubscribeUrl,
  });
  const accepted = Boolean(sent.ok && sent.id);
  if (accepted) {
    await admin.from("mail_outbox").update({ sent_at: new Date().toISOString() }).eq("id", row.id);
  } else {
    await admin.from("mail_outbox").update({ sent_at: null }).eq("id", row.id);
  }
  const stored = row.idempotency_key
    ? row.idempotency_key
    : ((
        await admin
          .from("mail_outbox")
          .select("idempotency_key" as never)
          .eq("id", row.id)
          .maybeSingle()
      ).data as { idempotency_key?: string | null } | null)?.idempotency_key;
  const parsed = parseCoupleMailIdempotencyKey(stored);
  if (!parsed) return;
  const pending = await admin
    .from("notification_deliveries" as never)
    .select("id")
    .eq("recipient_email", parsed.email)
    .eq("event_type", parsed.eventType)
    .eq("event_key", parsed.eventKey)
    .eq("channel", "email")
    .maybeSingle();
  const deliveryId = (pending.data as { id?: string } | null)?.id;
  if (!deliveryId) return;
  await admin
    .from("notification_deliveries" as never)
    .update({
      status: accepted ? "sent" : "failed",
      provider_message_id: accepted ? sent.id : null,
    } as never)
    .eq("id", deliveryId);
}

export async function sendInvitationEmail(input: {
  to: string;
  title: string;
  url: string;
  role: "couple" | "vendor";
  partnerOne?: string;
  partnerTwo?: string;
}) {
  const { coupleGreetingName, greetingLine } = await import("@/lib/domain/auth-confirm");
  const greeting = greetingLine(coupleGreetingName(input.partnerOne, input.partnerTwo));
  const body = input.role === "vendor"
    ? `${greeting}\nLes mariés vous ouvrent leur espace. Le lien vous y dépose directement.`
    : `${greeting}\nVotre espace mariage est prêt. Le lien vous y dépose directement.`;
  await sendEmail({
    to: input.to,
    subject: `Invitation · ${input.title}`,
    heading: greeting,
    body,
    buttonLabel: "Ouvrir mon espace",
    buttonUrl: input.url,
  });
}

export async function magicInvitationUrl(input: {
  email: string;
  role: "couple" | "vendor";
  token: string;
  fallback: string;
}): Promise<string> {
  const built = await buildInvitationConfirmUrl({
    email: input.email,
    role: input.role,
    token: input.token,
    next: `/invitation/${input.token}`,
  });
  return built ?? input.fallback;
}

export async function sendCoupleMail(
  supabase: Client,
  weddingId: string,
  message: { subject: string; heading: string; body: string; buttonLabel: string; path: string },
) {
  const { data: members } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", weddingId)
    .eq("member_role", "couple");
  const ids = (members ?? []).map((member) => member.user_id);
  if (ids.length === 0) return;
  const { data: profiles } = await supabase
    .from("profiles")
    .select("email, notify_email")
    .in("id", ids);
  await Promise.all(
    (profiles ?? [])
      .filter((profile) => profile.notify_email && profile.email)
      .map((profile) =>
        sendEmail({
          to: profile.email,
          subject: message.subject,
          heading: message.heading,
          body: message.body,
          buttonLabel: message.buttonLabel,
          buttonUrl: message.path,
        }),
      ),
  );
}

export async function sendMemberMail(
  supabase: Client,
  weddingId: string,
  exceptUserId: string,
  message: { subject: string; heading: string; body: string; buttonLabel: string; path: string },
) {
  const { data: members } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", weddingId)
    .neq("user_id", exceptUserId);
  const ids = (members ?? []).map((member) => member.user_id);
  if (ids.length === 0) return;
  const { data: profiles } = await supabase.from("profiles").select("email, notify_email").in("id", ids);
  await Promise.all(
    (profiles ?? [])
      .filter((profile) => profile.notify_email && profile.email)
      .map((profile) =>
        sendEmail({
          to: profile.email,
          subject: message.subject,
          heading: message.heading,
          body: message.body,
          buttonLabel: message.buttonLabel,
          buttonUrl: message.path,
        }),
      ),
  );
}

export function testerGrantEmailContent(input: {
  firstName?: string;
  planLabel: string;
  discountPercent: number;
  url: string;
  grantType?: "tester" | "lifetime";
  existingAccount?: boolean;
}) {
  const who = input.firstName?.trim() ? `${input.firstName.trim()}, ` : "";
  const offer =
    input.grantType === "lifetime"
      ? `RINGLINK vous offre ${input.planLabel} pour toujours.`
      : `RINGLINK vous offre ${input.planLabel} pendant un an, puis -${input.discountPercent} % à vie.`;
  const body = input.existingAccount
    ? `${who}${offer} Ouvrez RINGLINK et touchez Activer.`
    : input.grantType === "lifetime"
      ? `${who}un accès prestataire vous est offert pour toujours, avec la formule ${input.planLabel}.`
      : `${who}un accès prestataire vous est ouvert : un an avec la formule ${input.planLabel}, puis une remise de ${input.discountPercent} % sur les formules.`;
  return {
    subject: "Invitation à rejoindre RINGLINK",
    heading: "Vous êtes invité sur RINGLINK",
    body,
    buttonLabel: input.existingAccount ? "Activer l'offre" : "Rejoindre en tant que prestataire",
    buttonUrl: input.url,
  };
}

export async function sendTesterGrantEmail(input: {
  to: string;
  firstName?: string;
  planLabel: string;
  discountPercent: number;
  url: string;
  grantType?: "tester" | "lifetime";
  existingAccount?: boolean;
}): Promise<boolean> {
  const content = testerGrantEmailContent(input);
  return sendEmail({ to: input.to, ...content });
}

