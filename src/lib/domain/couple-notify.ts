import { invitationPath, safeNextPath } from "@/lib/domain/paths";

export type PendingCoupleInvite = {
  email: string;
  token: string;
};

export type CoupleNotifyPlan =
  | { mode: "members"; memberIds: string[] }
  | { mode: "invites"; invites: PendingCoupleInvite[] }
  | { mode: "none" };

/** Couple déjà membre : notifications membres. Sinon, invitations encore en attente. */
export function coupleNotifyPlan(input: {
  coupleMemberIds: string[];
  pendingInvites: PendingCoupleInvite[];
}): CoupleNotifyPlan {
  const memberIds = [...new Set(input.coupleMemberIds.filter(Boolean))];
  if (memberIds.length > 0) return { mode: "members", memberIds };
  const invites = input.pendingInvites.filter(
    (invite) => invite.email.trim() && /^[0-9a-f]{64}$/.test(invite.token),
  );
  if (invites.length > 0) return { mode: "invites", invites };
  return { mode: "none" };
}

export function invitationThenPath(token: string, nextPath: string): string {
  const next = safeNextPath(nextPath, "");
  if (!next) return invitationPath(token);
  return `${invitationPath(token)}?next=${encodeURIComponent(next)}`;
}

export function invitationTokenFromNext(nextPath: string): string | null {
  if (!nextPath.startsWith("/invitation/")) return null;
  const token = nextPath.slice("/invitation/".length).split("?")[0] ?? "";
  return /^[0-9a-f]{64}$/.test(token) ? token : null;
}

export function invitationFollowPath(nextPath: string, weddingId: string): string {
  const fallback = `/mariage/${weddingId}`;
  if (!nextPath.startsWith("/invitation/")) return fallback;
  const query = nextPath.includes("?") ? nextPath.slice(nextPath.indexOf("?") + 1) : "";
  const next = safeNextPath(new URLSearchParams(query).get("next"), "");
  if (next.startsWith(`/mariage/${weddingId}`)) return next;
  return fallback;
}

export function emailAlreadyDelivered(status: string | null | undefined): boolean {
  return status === "sent" || status === "delivered" || status === "pending";
}

export const MESSAGE_EMAIL_DEBOUNCE_MS = 15 * 60 * 1000;

export function coupleQuoteHref(weddingId: string): string {
  return `/mariage/${weddingId}/documents`;
}

export function coupleMessageHref(weddingId: string, vendorUserId: string): string {
  return `/mariage/${weddingId}/messages?avec=${encodeURIComponent(vendorUserId)}&fil=${encodeURIComponent(vendorUserId)}`;
}

export function coupleMailIdempotencyKey(eventType: string, eventKey: string, email: string): string {
  return `${eventType}:${eventKey}:${email.trim().toLowerCase()}`;
}

export function parseCoupleMailIdempotencyKey(key: string | null | undefined): {
  eventType: string;
  eventKey: string;
  email: string;
} | null {
  if (!key) return null;
  const first = key.indexOf(":");
  const last = key.lastIndexOf(":");
  if (first <= 0 || last <= first) return null;
  const eventType = key.slice(0, first);
  const eventKey = key.slice(first + 1, last);
  const email = key.slice(last + 1).trim().toLowerCase();
  if (!eventType || !eventKey || !email.includes("@")) return null;
  return { eventType, eventKey, email };
}

export function coupleMailDebouncePrefix(eventType: string, weddingId: string): string {
  return `${eventType}:${weddingId}:`;
}

export function coupleMailOutboxKind(eventType: string): "quote" | "message" | "document" | "invitation" {
  if (eventType === "new_message") return "message";
  if (eventType === "document_requested") return "document";
  if (eventType === "invitation_sent") return "invitation";
  return "quote";
}

export function coupleMailDebouncedEvent(eventType: string): boolean {
  return eventType === "new_message" || eventType === "document_requested";
}

export function messageThreadDebounceKey(weddingId: string, vendorUserId: string, email: string): string {
  return `thread:${weddingId}:${vendorUserId}:${email.trim().toLowerCase()}`;
}

export function messageEmailDebounced(lastSentAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastSentAt) return false;
  const then = new Date(lastSentAt).getTime();
  return Number.isFinite(then) && now - then < MESSAGE_EMAIL_DEBOUNCE_MS;
}
