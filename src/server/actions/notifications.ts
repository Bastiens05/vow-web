"use server";

import { requireSession } from "@/server/session";
import { createClient } from "@/lib/supabase/server";
import { markAlertsRead } from "@/server/actions/day";

export async function markNotificationRead(notificationId: string) {
  const session = await requireSession();
  if (!notificationId) return;
  const supabase = await createClient();
  await supabase.from("notification_reads").upsert(
    { notification_id: notificationId, user_id: session.userId },
    { onConflict: "notification_id,user_id", ignoreDuplicates: true },
  );
}

export async function markAllNotificationsRead() {
  await markAlertsRead();
}
