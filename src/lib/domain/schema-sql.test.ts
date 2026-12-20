import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = readdirSync("supabase/migrations").filter((name) => name.endsWith(".sql")).sort();
const sql = files.map((name) => readFileSync(`supabase/migrations/${name}`, "utf8")).join("\n");

describe("migration", () => {
  it("enables row level security on every public table", () => {
    const tables = [...sql.matchAll(/create table(?: if not exists)? public\.(\w+)/g)].map((match) => match[1]);
    expect(tables).toEqual([
      "profiles",
      "vendor_profiles",
      "vendor_offers",
      "vendor_photos",
      "weddings",
      "wedding_members",
      "invitations",
      "messages",
      "documents",
      "timeline_slots",
      "timeline_comments",
      "wedding_practical",
      "photo_groups",
      "guests",
      "wedding_notifications",
      "notification_reads",
      "push_subscriptions",
      "timeline_suggestions",
      "timeline_templates",
      "leads",
      "reminders",
      "signature_requests",
      "quotes",
      "invoices",
      "deposits",
      "reviews",
      "questionnaires",
      "questionnaire_items",
      "wedding_stops",
      "deliveries",
      "delivery_files",
      "mail_outbox",
      "vendor_members",
      "vendor_team_invites",
      "availability_rules",
      "appointments",
      "rsvp_pages",
      "rsvp_answers",
      "seating_tables",
      "seating_assignments",
      "wedding_budgets",
      "budget_lines",
      "wedding_sites",
      "calendar_feeds",
      "timeline_assignees",
      "timeline_ready",
      "rain_plans",
      "rain_stops",
      "rain_slots",
      "technical_needs",
      "venue_limits",
      "weather_settings",
      "weather_checks",
      "recommendations",
      "recommendation_events",
      "admin_emails",
      "admins",
      "vendor_billing",
      "tester_codes",
      "tester_redemptions",
      "vault_items",
      "vault_shares",
      "wedding_music",
      "assistant_usage",
      "wedding_profile",
      "profile_field_access",
      "quote_intakes",
      "brief_sends",
      "payment_installments",
      "wedding_time_entries",
      "cashflow_snapshots",
      "vendor_cash_settings",
      "cash_notices",
      "tech_templates",
      "wedding_tech",
      "venue_capabilities",
      "tech_issues",
      "crew_members",
      "crew_assignments",
      "delivery_tracks",
      "vendor_credentials",
      "credential_shares",
      "credential_links",
      "proven_references",
      "anniversary_templates",
      "anniversary_queue",
      "marketing_optouts",
      "wedding_briefings",
      "vendor_brief_notes",
      "briefing_listens",
      "comp_plan_emails",
      "tester_grants",
      "grant_notices",
      "admin_notices",
      "admin_notice_reads",
      "vendor_document_templates",
      "wedding_document_requests",
      "vendor_vault_files",
      "vendor_vault_versions",
      "vendor_vault_shares",
      "message_reads",
      "vendor_billing_identity",
      "vendor_invoice_counters",
      "invoice_payments",
      "storage_relocations",
      "wedding_songs",
      "wedding_places",
      "guest_diets",
      "budget_posts",
      "budget_deposits",
      "wedding_tasks",
      "questionnaire_drafts",
      "shot_items",
      "guest_families",
      "guest_family_members",
      "beauty_plans",
      "beauty_slots",
      "bubble_documents",
      "timeline_personal_shifts",
      "document_shares",
      "vendor_quick_replies",
      "circle_confirmations",
      "document_shares",
      "presentation_interest",
      "billing_sequences",
      "billing_documents",
    ]);
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
  });

  it("keeps the shot list to the couple, the photographer and the videographer", () => {
    const start = sql.lastIndexOf("create table if not exists public.shot_items");
    const end = sql.indexOf("create table if not exists public.beauty_plans", start);
    const shotSql = sql.slice(start, end);
    expect(start).toBeGreaterThan(0);
    expect(shotSql).toContain("v.category::text in ('photographer', 'videographer')");
    expect(shotSql).toContain("policy shot_items_all");
    expect(shotSql).toContain("function public.shot_guest_names");
    expect(shotSql).not.toContain("'dj'");
    expect(shotSql).not.toContain("'caterer'");
  });

  it("hides a couple's questionnaire draft from every vendor", () => {
    const start = sql.lastIndexOf("create table if not exists public.questionnaire_drafts");
    const draftSql = sql.slice(start, sql.indexOf("create or replace function public.guard_questionnaire_item", start));
    expect(start).toBeGreaterThan(0);
    expect(draftSql).toContain("policy questionnaire_drafts_couple");
    expect(draftSql).toContain("public.is_wedding_couple(wedding_id)");
    expect(draftSql).toContain("public.owns_vendor(vendor_id) and public.is_wedding_vendor(wedding_id)");
    expect(draftSql).not.toContain("policy questionnaire_drafts_vendor");
    expect(sql).toContain("new.answer := old.answer");
  });

  it("creates both storage buckets and member-only document policies", () => {
    expect(sql).toContain("'vendor-media'");
    expect(sql).toContain("'wedding-documents'");
    expect(sql).toContain("'wedding-gallery'");
    expect(sql).toContain("wedding_documents_select");
    expect(sql).toContain("is_wedding_member");
  });

  it("lets only the couple and the planner write photo groups", () => {
    expect(sql).toContain("function public.can_compose_photo_groups(wid uuid)");
    expect(sql).toContain("policy photo_groups_insert");
    expect(sql).toContain("public.can_compose_photo_groups(wedding_id)");
    expect(sql).toContain("function public.mark_photo_group_called(p_group uuid)");
    expect(sql).toContain("security definer");
  });

  it("records a message as read for the current user only", () => {
    expect(sql).toContain("create table public.message_reads");
    expect(sql).toContain("policy message_reads_insert");
    expect(sql).toContain("user_id = auth.uid()");
    expect(sql).toContain("function public.unread_message_count()");
    expect(sql).toContain("security invoker");
  });

  it("locks invoice numbers and lets a couple read invoices addressed to them", () => {
    expect(sql).toContain("function public.assign_invoice_number()");
    expect(sql).toContain("last_number = public.vendor_invoice_counters.last_number + 1");
    expect(sql).toContain("function public.lock_issued_invoice()");
    expect(sql).toContain("raise exception 'Facture déjà émise'");
    expect(sql).toContain("function public.relocate_wedding_storage(p_keep uuid, p_drop uuid)");
    expect(sql).toContain("function public.delete_my_account()");
    expect(sql).toContain("function public.my_account_files()");
    expect(sql).toContain("function public.wedding_invoice_vendors(p_wedding uuid)");
    expect(sql).toContain("function public.wedding_guest_names(p_wedding uuid)");
    expect(sql).toContain("v.category::text = 'photographer'");
    expect(sql).toContain("public.is_wedding_couple(p_wedding)");
    expect(sql).toContain("on delete set null");
    expect(sql).toContain("function public.issue_invoice_from_quote(p_quote uuid)");
    expect(sql).toContain("policy invoice_payments_select");
    expect(sql).toContain("public.owns_vendor(vendor_id) or public.is_wedding_couple(wedding_id)");
    expect(sql).toContain("policy invoice_payments_insert");
    expect(sql).not.toContain("policy invoice_payments_update");
    expect(sql).not.toContain("policy invoice_payments_delete");
    expect(sql).toContain("policy vendor_billing_identity_all");
    expect(sql).toContain("policy vendor_invoice_counters_select");
    expect(sql).toContain("policy invoices_insert");
    expect(sql).toContain("policy invoices_update");
    expect(sql).not.toContain("policy invoices_delete");
  });

  it("lets a vendor read only the invitation addressed to them", () => {
    expect(sql).toContain("revoke select (token) on table public.invitations from public, anon, authenticated");
    expect(sql).toContain("revoke select on table public.invitations from public, anon, authenticated");
    expect(sql).toContain("grant select (\n  id,\n  wedding_id,\n  email,\n  invited_role,\n  invited_by,\n  expires_at,\n  accepted_at,\n  accepted_by,\n  invitee_name,\n  invitee_trade,\n  invite_source,\n  created_at\n) on table public.invitations to authenticated");
    expect(sql).toContain("revoke insert, update, delete on table public.invitations from public, anon");
    expect(sql).toContain("or accepted_by = auth.uid()");
    expect(sql).toContain("and invited_by = auth.uid()");
    expect(sql).toContain("auth.jwt() ->> 'email' does not match invitations.email");
  });

  it("keeps a search invitation address off the couple select", () => {
    expect(sql).toContain("invite_source <> 'search'");
    expect(sql).toContain("function public.couple_invitation_cards(p_wedding uuid)");
    expect(sql).toContain("when i.invite_source = 'search' then null");
    expect(sql).toContain("invite_source = 'search'");
  });

  it("lets the couple write diets and only the caterer and the pastry chef read them", () => {
    const start = sql.indexOf("create or replace function public.can_read_guest_diets");
    const dietSql = sql.slice(start, sql.indexOf("create or replace function public.guest_diets_lock", start));
    expect(start).toBeGreaterThan(0);
    expect(sql).toContain("policy guest_diets_select");
    expect(sql).toContain("policy guest_diets_insert");
    expect(sql).toContain("policy guest_diets_update");
    expect(sql).toContain("policy guest_diets_delete");
    expect(sql).toContain("v.category::text in ('caterer', 'cake')");
    expect(sql).toContain("public.is_wedding_couple(wedding_id)");
    expect(dietSql).not.toContain("'dj'");
    expect(dietSql).not.toContain("'photographer'");
    expect(dietSql).not.toMatch(/\bemail\b/i);
    expect(dietSql).not.toMatch(/\bphone\b/i);
    expect(sql).toContain("alter table public.guest_diets enable row level security");
  });

  it("opens the seating plan to the couple, the caterer, the venue and the planner", () => {
    const start = sql.lastIndexOf("-- Plan de table : forme ronde ou rectangulaire.");
    const end = sql.indexOf("-- Champs simples et brouillon", start);
    const seatingSql = sql.slice(start, end);
    expect(start).toBeGreaterThan(0);
    expect(seatingSql).toContain("v.category::text in ('caterer', 'venue', 'planner')");
    expect(seatingSql).toContain("policy seating_tables_read");
    expect(seatingSql).toContain("policy seating_assignments_read");
    expect(seatingSql).toContain("public.can_read_seating(wedding_id)");
    expect(seatingSql).toContain("public.is_wedding_couple(wedding_id)");
    expect(seatingSql).toContain("shape in ('round', 'rect')");
    expect(seatingSql).not.toContain("'dj'");
    expect(seatingSql).not.toContain("'photographer'");
    expect(seatingSql).not.toContain("'cake'");
  });

  it("keeps the couple budget posts private", () => {
    const start = sql.lastIndexOf("create table if not exists public.budget_posts");
    const end = sql.indexOf("-- Plan de table : forme ronde", start);
    const budgetSql = sql.slice(start, end);
    expect(start).toBeGreaterThan(0);
    expect(budgetSql).toContain("policy budget_posts_couple");
    expect(budgetSql).toContain("policy budget_deposits_couple");
    expect(budgetSql).toContain("public.is_wedding_couple(wedding_id)");
    expect(budgetSql).not.toContain("is_wedding_vendor");
    expect(budgetSql).toContain("alter table public.budget_posts enable row level security");
    expect(budgetSql).toContain("alter table public.budget_deposits enable row level security");
  });

  it("lets the couple write songs and the DJ read them", () => {
    expect(sql).toContain("create table if not exists public.wedding_songs");
    expect(sql).toContain("policy wedding_songs_select");
    expect(sql).toContain("policy wedding_songs_insert");
    expect(sql).toContain("policy wedding_songs_delete");
    expect(sql).toContain("category = 'dj'");
    expect(sql).toContain("public.is_wedding_couple(wedding_id)");
    expect(sql).toContain("policy wedding_songs_update");
    expect(sql).toContain("revoke update on table public.wedding_songs from public, anon, authenticated");
    expect(sql).toContain("grant update (moment) on table public.wedding_songs to authenticated");
  });

  it("drops truncate and anon rights on the new tables", () => {
    const harden = readFileSync("supabase/migrations/20261129214901_harden_table_grants.sql", "utf8");
    for (const table of [
      "guest_diets",
      "budget_posts",
      "budget_deposits",
      "wedding_tasks",
      "questionnaire_drafts",
      "shot_items",
      "guest_families",
      "guest_family_members",
      "beauty_plans",
      "beauty_slots",
      "bubble_documents",
      "timeline_personal_shifts",
      "wedding_places",
      "seating_tables",
      "seating_assignments",
    ]) {
      expect(harden).toContain(`revoke all on table public.${table} from public, anon, authenticated`);
      expect(harden).toContain(`grant select, insert, update, delete on table public.${table} to authenticated`);
    }
    expect(harden).toContain("revoke all on table public.invitations from public, anon, authenticated");
    expect(harden).toContain("grant delete on table public.invitations to authenticated");
    const columns = harden.slice(harden.indexOf("grant select ("), harden.indexOf(") on table public.invitations"));
    expect(columns).not.toMatch(/\btoken\b/);
    expect(harden).not.toMatch(/grant\s+[^;]*\s+to\s+anon/i);
    expect(harden).not.toMatch(/truncate[^;]*to\s+authenticated/i);
  });

  it("lets the couple or the planner shift the day, and a vendor only their own offset", () => {
    const day = readFileSync("supabase/migrations/20261129214855_day_shift_roles.sql", "utf8");
    expect(day).toContain("function public.can_edit_day");
    expect(day).toContain("category = 'planner'");
    expect(day).toContain("policy timeline_personal_select");
    expect(day).toContain("policy timeline_personal_insert");
    expect(day).toContain("user_id = auth.uid()");
    expect(day).toContain("'notification_id', null");
    expect(day).toContain("function public.post_shift_note");
  });

  it("keeps the retroplanning private to the couple", () => {
    expect(sql).toContain("create table if not exists public.wedding_tasks");
    expect(sql).toContain("policy wedding_tasks_select");
    expect(sql).toContain("policy wedding_tasks_insert");
    expect(sql).toContain("policy wedding_tasks_update");
    expect(sql).toContain("policy wedding_tasks_delete");
    expect(sql).toContain("using (public.is_wedding_couple(wedding_id))");
  });

  it("lets the couple write places and the vendors read them", () => {
    expect(sql).toContain("create table if not exists public.wedding_places");
    expect(sql).toContain("policy wedding_places_select");
    expect(sql).toContain("policy wedding_places_insert");
    expect(sql).toContain("using (public.is_wedding_member(wedding_id))");
    expect(sql).toContain("with check (public.is_wedding_couple(wedding_id))");
  });

  it("lets a couple resolve a vendor on their own wedding", () => {
    expect(sql).toContain("function public.wedding_vendor_id(p_wedding uuid, p_user uuid)");
    expect(sql).toContain("public.is_wedding_couple(p_wedding)");
    expect(sql).toContain("security definer");
  });

  it("limits wedding documents to the couple, the uploader and explicit recipients", () => {
    const file = readFileSync("supabase/migrations/20261205234500_document_recipients.sql", "utf8");
    expect(file).toContain("policy documents_select");
    expect(file).toContain("drop policy if exists documents_staff_select");
    expect(file).toContain("public.can_read_document(id)");
    expect(file).toContain("public.can_read_wedding_file(name)");
    expect(file).toContain("s.vendor_user_id = (select auth.uid())");
    expect(file).not.toContain("insert into public.document_shares");
    expect(file).not.toContain("is_wedding_member");
  });

  it("creates document shares before the recipients migration, without touching existing rows", () => {
    const file = readFileSync("supabase/migrations/20261205234400_document_shares.sql", "utf8");
    expect(file).toContain("create table if not exists public.document_shares");
    expect(file).toContain("primary key (document_id, vendor_user_id)");
    expect(file).toContain("shared_by uuid not null");
    expect(file).toContain("alter table public.document_shares enable row level security");
    expect(file).toContain("vendor_user_id = (select auth.uid())");
    expect(file).toContain("public.is_wedding_couple(d.wedding_id)");
    expect(file.toLowerCase()).not.toContain("delete from");
    expect(file.toLowerCase()).not.toContain("update public.");
    expect(file.toLowerCase()).not.toContain("insert into");
  });

  it("keeps signup notices readable only by admins and off the realtime feed", () => {
    const file = readFileSync("supabase/migrations/20261205233000_admin_notices_admin_only.sql", "utf8");
    expect(file).toContain("policy admin_notices_select");
    expect(file).toContain("using (public.is_admin())");
    expect(file).toContain("user_id = auth.uid() and public.is_admin()");
    expect(file).toContain("alter publication supabase_realtime drop table public.admin_notices");
    expect(file).toContain("revoke insert, update, delete on table public.admin_notices from authenticated");
  });

  it("lets the couple accept a sent quote and the vendor read issued invitations", () => {
    const file = readFileSync("supabase/migrations/20261220140000_couple_quote_accept_vendor_invites.sql", "utf8");
    expect(file).toContain("function public.accept_wedding_quote(p_quote uuid)");
    expect(file).toContain("Seul le couple peut accepter ce devis");
    expect(file).toContain("function public.vendor_invitation_cards(p_wedding uuid)");
    expect(file).toContain("i.invited_by = auth.uid()");
    expect(file).toContain("Ne pas l'exécuter tant que Bastien ne l'a pas accepté");
  });

  it("does not embed a shared access code", () => {
    expect(sql.toLowerCase()).not.toContain("access_code");
    expect(sql).not.toMatch(/password\s+text/i);
  });
});
