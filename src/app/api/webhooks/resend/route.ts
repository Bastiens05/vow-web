import {
  deliveryStatusFromResendEvent,
  providerMessageIdFromResendEvent,
} from "@/lib/domain/resend-delivery";
import { verifyResendSignature } from "@/server/resend-signature";
import { logMissingServiceRoleOnce, serviceClient } from "@/server/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret) {
    return Response.json({ error: "Webhook Resend non configuré." }, { status: 503 });
  }

  const payload = await request.text();
  const valid = verifyResendSignature(
    payload,
    {
      id: request.headers.get("svix-id"),
      timestamp: request.headers.get("svix-timestamp"),
      signature: request.headers.get("svix-signature"),
    },
    secret,
  );
  if (!valid) {
    return Response.json({ error: "Signature invalide." }, { status: 400 });
  }

  let event: { type?: string; data?: unknown };
  try {
    event = JSON.parse(payload) as { type?: string; data?: unknown };
  } catch {
    return Response.json({ error: "Corps illisible." }, { status: 400 });
  }

  const status = deliveryStatusFromResendEvent(event.type);
  const providerMessageId = providerMessageIdFromResendEvent(event.data);
  if (!status || !providerMessageId) {
    return Response.json({ received: true });
  }

  const admin = serviceClient();
  if (!admin) {
    logMissingServiceRoleOnce("resend-webhook");
    return Response.json({ error: "Service indisponible." }, { status: 503 });
  }

  const updated = await admin
    .from("notification_deliveries" as never)
    .update({ status } as never)
    .eq("provider_message_id", providerMessageId)
    .eq("channel", "email");
  if (updated.error) {
    console.error("[resend-webhook] mise à jour impossible", { status, code: updated.error.code ?? "unknown" });
    return Response.json({ error: "Mise à jour impossible." }, { status: 500 });
  }

  return Response.json({ received: true });
}
