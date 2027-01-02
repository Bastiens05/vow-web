import { cache } from "react";
import { vendorAccess } from "@/lib/domain/billing";
import { READ_ONLY_WRITE_MESSAGE, vendorCanWrite } from "@/lib/domain/read-only";
import { getSession } from "@/server/session";

export const vendorWriteState = cache(async (): Promise<{ blocked: boolean; reason: string | null }> => {
  const session = await getSession();
  if (!session) return { blocked: false, reason: null };
  const access = vendorAccess({
    role: session.profile.role,
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    trialStartedAt: session.billing && "trial_started_at" in session.billing ? session.billing.trial_started_at : null,
  });
  return { blocked: session.profile.role === "vendor" && !vendorCanWrite(access.reason), reason: access.reason };
});

export async function vendorWriteBlockedMessage(): Promise<string | null> {
  const state = await vendorWriteState();
  return state.blocked ? READ_ONLY_WRITE_MESSAGE : null;
}

export async function denyVendorWriteResponse(): Promise<Response | null> {
  const message = await vendorWriteBlockedMessage();
  if (!message) return null;
  return Response.json({ error: message }, { status: 403 });
}
