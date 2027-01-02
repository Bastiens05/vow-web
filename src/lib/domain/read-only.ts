export const READ_ONLY_WRITE_MESSAGE =
  "Votre essai est terminé : votre compte est en lecture seule.";

export const READ_ONLY_ALLOWED_TABLES = new Set([
  "notification_reads",
  "message_reads",
  "admin_notice_reads",
  "grant_notices",
  "push_subscriptions",
  "privacy_requests",
  "profiles",
  "beta_feedback",
]);

export const READ_ONLY_ALLOWED_RPC = new Set([
  "mark_grant_notices_seen",
  "mark_admin_notices_seen",
  "unread_message_count",
  "my_pending_invitations",
  "choose_vendor_plan",
  "activate_tester_grant",
  "accept_invitation",
  "decline_invitation",
  "my_profile_slice",
  "wedding_directory",
  "is_wedding_couple",
  "is_wedding_staff",
  "is_wedding_member",
  "is_wedding_vendor",
  "staff_wedding_ids",
  "list_sent_invitations",
  "preview_invitation",
  "wedding_vendor_cards",
  "wedding_vendor_id",
  "open_slots",
  "public_site",
  "calendar_events",
  "appointment_event",
  "founder_paying_count",
  "gallery_guest_catalog",
  "lookup_tester_invite",
  "lookup_beta_tester_invite",
  "submit_beta_feedback",
  "mark_beta_feedback_notices_seen",
  "founder_offer_taken",
  "subscriber_kpi_counts",
  "beta_tester_places_taken",
  "tester_places_remaining",
  "submit_tester_application",
  "record_reco_click",
  "unsubscribe_reminders",
  "unsubscribe_marketing",
  "owns_vendor",
]);

export function vendorCanWrite(reason: string): boolean {
  return (
    reason === "admin" ||
    reason === "trial" ||
    reason === "active" ||
    reason === "tester" ||
    reason === "couple" ||
    reason === "legacy"
  );
}

export function readOnlyWriteAllowed(pathname: string, search = ""): boolean {
  const path = pathname.split("?")[0] ?? pathname;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (path === "/abonnement" || path.startsWith("/abonnement/")) return true;
  if (path === "/compte" || path.startsWith("/compte/")) return true;
  if (path === "/nouveautes" || path === "/alertes") return true;
  if (path === "/mot-de-passe" || path === "/mot-de-passe-oublie") return true;
  if (path.startsWith("/api/compte/")) return true;
  if (path.startsWith("/api/stripe")) return true;
  if (path.startsWith("/api/cron/")) return true;
  if (path === "/api/push/subscribe") return true;
  if (path === "/reglages") {
    const view = params.get("v");
    return view === "abonnement" || view === "donnees" || view === "securite" || view === null;
  }
  return false;
}
