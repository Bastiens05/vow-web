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
