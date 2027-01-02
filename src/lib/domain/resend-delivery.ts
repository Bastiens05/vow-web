export const RESEND_DELIVERY_STATUSES = ["delivered", "bounced", "complained"] as const;

export type ResendDeliveryStatus = (typeof RESEND_DELIVERY_STATUSES)[number];

export function deliveryStatusFromResendEvent(type: string | undefined | null): ResendDeliveryStatus | null {
  if (type === "email.delivered") return "delivered";
  if (type === "email.bounced") return "bounced";
  if (type === "email.complained") return "complained";
  return null;
}

export function providerMessageIdFromResendEvent(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const emailId = (data as { email_id?: unknown }).email_id;
  return typeof emailId === "string" && emailId.trim() ? emailId.trim() : null;
}

export function warningDeliveryCountsAsSent(status: string | null | undefined, providerMessageId: string | null | undefined): boolean {
  if (!providerMessageId?.trim()) return false;
  return status === "sent" || status === "delivered";
}
