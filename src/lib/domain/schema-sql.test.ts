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
      "wedding_music",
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
      "vendor_activity",
      "document_shares",
      "gallery_settings",
      "gallery_locks",
      "gallery_selections",
      "gallery_selection_items",
      "gallery_proofs",
      "wedding_shared_facts",
      "privacy_requests",
      "vendor_agent_names",
      "ai_monthly_budget",
      "gallery_photos",
      "gallery_downloads",
      "pennylane_archives",
      "vendor_rdv_answers",
      "vendor_offer_options",
      "vendor_offer_options_state",
      "gallery_face_consents",
      "gallery_face_designations",
      "gallery_face_access_log",
      "vendor_referral_codes",
      "vendor_referrals",
      "vendor_price_inputs",
      "notification_preferences",
      "notification_deliveries",
      "vendor_ai_settings",
      "vendor_ai_settings_history",
      "photo_publication_choices",
      "photo_publication_exclusions",
      "venue_scout_notes",
      "admin_purge_log",
      "trial_lifecycle_sends",
      "stripe_webhook_events",
      "beta_tester_settings",
      "beta_tester_invites",
      "beta_tester_acceptances",
      "beta_feedback",
      "beta_feedback_notices",
      "beta_feedback_notice_reads",
      "tester_applications",
      "tester_application_notices",
      "tester_application_notice_reads",
      "founder_seats",
      "vendor_client_imports",
      "vendor_client_import_rows",
      "vendor_followup_settings",
      "vendor_followup_sends",
      "gallery_activity",
      "copyright_assignments",
      "switch_offers",
      "quote_catalog_items",
      "quote_templates",
      "quote_template_lines",
      "quote_lines",
      "vendor_contract_templates",
      "wedding_contracts",
      "contract_signers",
      "signature_proofs",
    ]);
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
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

  it("lets a couple resolve a vendor on their own wedding", () => {
    expect(sql).toContain("function public.wedding_vendor_id(p_wedding uuid, p_user uuid)");
    expect(sql).toContain("public.is_wedding_couple(p_wedding)");
    expect(sql).toContain("security definer");
  });

  it("restreint marketing_optouts et empêche le prestataire de rejeter un avis", () => {
    expect(sql).toContain("drop policy if exists marketing_optouts_owner");
    expect(sql).toContain("policy marketing_optouts_select_own");
    expect(sql).toContain("policy marketing_optouts_delete_own");
    expect(sql).toContain("function public.record_marketing_optout(p_vendor_id uuid default null)");
    expect(sql).toContain("function public.unsubscribe_marketing(p_token text, p_vendor_id uuid default null)");
    expect(sql).toContain("function public.marketing_is_opted_out(p_email text, p_vendor_id uuid default null)");
    expect(sql).toContain("grant execute on function public.marketing_is_opted_out(text, uuid) to service_role");
    expect(sql).toContain("drop policy if exists reviews_vendor_update");
    expect(sql).toContain("function public.flag_review(p_id uuid, p_reason text, p_comment text)");
    expect(sql).toContain("function public.decide_review(p_id uuid, p_decision text, p_note text default '')");
    expect(sql).toContain("status in ('published', 'flagged')");
    expect(sql).toContain("revoke all on public.reviews from public, anon, authenticated");
    const latest = readFileSync("supabase/migrations/20261231220000_optouts_reviews_moderation.sql", "utf8");
    expect(latest).toContain("drop policy if exists reviews_vendor_update");
    expect(latest).not.toContain("create policy reviews_vendor_update");
    expect(latest).toContain("set search_path = public");
    expect(latest).toContain("security definer");
  });

  it("ferme la lecture des notifications sans destinataire et retire les extraits de message", () => {
    const latest = readFileSync("supabase/migrations/20261231230000_notifications_private.sql", "utf8");
    expect(latest).toContain("Nouveau message");
    expect(latest).toContain("recipient_user_id = auth.uid()");
    expect(latest).toContain("delete from public.wedding_notifications");
    expect(sql).toContain("create table if not exists public.gallery_settings");
    const health = readFileSync("supabase/migrations/20270101090000_rsvp_health_consent.sql", "utf8");
    expect(health).toContain("healthConsent");
    expect(health).toContain("create or replace function public.submit_rsvp");
    expect(health).toContain("rsvp_health_ready");
    const gallery = readFileSync("supabase/migrations/20270101100000_gallery_photographer_only.sql", "utf8");
    expect(gallery).toContain("v.category = 'photographer'");
    expect(gallery).toContain("can_read_gallery");
    const names = readFileSync("supabase/migrations/20270101120000_vendor_agent_names.sql", "utf8");
    expect(names).toContain("create table if not exists public.vendor_agent_names");
    expect(names).toContain("enable row level security");
    expect(names).toContain("owns_vendor(vendor_id)");
    const photos = readFileSync("supabase/migrations/20270101140000_gallery_photos.sql", "utf8");
    expect(photos).toContain("create table if not exists public.gallery_photos");
    expect(photos).toContain("gallery_guest_catalog");
    expect(photos).toContain("can_read_gallery");
    const founders = readFileSync("supabase/migrations/20270101150000_founder_paying_count.sql", "utf8");
    expect(founders).toContain("founder_paying_count");
    expect(founders).toContain("status = 'active'");
    const budget = readFileSync("supabase/migrations/20270101130000_ai_monthly_budget.sql", "utf8");
    expect(budget).toContain("consume_ai_budget");
    expect(budget).toContain("enable row level security");
    const extras = readFileSync("supabase/migrations/20270101170000_rdv_team_options.sql", "utf8");
    expect(extras).toContain("create table if not exists public.vendor_rdv_answers");
    expect(extras).toContain("vendor_offer_options");
    expect(extras).toContain("enable row level security");
    expect(extras).toContain("insert into public.vendor_offer_options");
    expect(extras).toContain("vendor_offer_options_state");
    expect(extras).toContain("starts_with(o.description, '__ringlink_option__')");
    expect(extras).toContain("__ringlink_option__");
    expect(extras).not.toContain("delete from public.vendor_offers");
    expect(extras).not.toContain("like '__ringlink_option__%'");
    const journey = readFileSync("supabase/migrations/20270101200000_create_manual_lead.sql", "utf8");
    expect(journey).toContain("create_manual_lead");
    expect(journey).toContain("security definer");
    expect(journey).not.toContain("start_vendor_trial");
    expect(journey).not.toContain("interval '14 days'");
    const invite = readFileSync("supabase/migrations/20270101210000_accept_invitation_no_merge.sql", "utf8");
    expect(invite).toContain("create or replace function public.accept_invitation");
    expect(invite).not.toContain("merge_weddings");
    const notice = readFileSync("supabase/migrations/20270101211000_notify_couple_quote.sql", "utf8");
    expect(notice).toContain("Nouveau devis à accepter");
    const pricing = readFileSync("supabase/migrations/20270101220000_pricing_referral_calculator.sql", "utf8");
    expect(pricing).toContain("vendor_price_inputs");
    expect(pricing).toContain("vendor_referrals");
    expect(pricing).toContain("ensure_vendor_referral_code");
    expect(pricing).toContain("intended_plan");
    expect(pricing).toContain("founder_forfeited");
    expect(pricing).toContain("interval '14 days'");
    expect(pricing).toContain("enable row level security");
    const readonly = readFileSync("supabase/migrations/20270102080000_trial_readonly_writes.sql", "utf8");
    expect(readonly).toContain("vendor_writes_allowed");
    expect(readonly).toContain("as restrictive for insert");
    expect(readonly).toContain("quotes");
    expect(readonly).toContain("trial_started_at is null");
    const definers = readFileSync("supabase/migrations/20270102120000_readonly_definer_functions.sql", "utf8");
    expect(definers).toContain("create_wedding");
    expect(definers).toContain("Compte en lecture seule");
    expect(definers).toContain("revoke execute on function public.vendor_writes_allowed() from anon");
    expect(definers).not.toContain("create_couple_wedding");
    const proof = readFileSync("supabase/migrations/20270102130000_trial_purge_email_proof.sql", "utf8");
    expect(proof).toContain("provider_message_id");
    expect(proof).toContain("notification_deliveries");
    const logos = readFileSync("supabase/migrations/20270102150000_wedding_vendor_logos.sql", "utf8");
    expect(logos).toContain("function public.wedding_vendor_logos");
    expect(logos).toContain("security definer");
    expect(logos).toContain("is_wedding_member");
    const webhook = readFileSync("supabase/migrations/20270102140000_notification_delivery_webhook.sql", "utf8");
    expect(webhook).toContain("notification_deliveries_provider_message_id_idx");
    expect(webhook).toContain("provider_message_id");
    expect(webhook).toContain("ne pas appliquer");
    const testers = readFileSync("supabase/migrations/20270102190000_beta_tester_program.sql", "utf8");
    expect(testers).toContain("beta_tester_invites");
    expect(testers).toContain("beta_feedback");
    expect(testers).toContain("user_id = (select auth.uid()) or public.is_admin()");
    expect(testers).toContain("Les 20 places testeurs sont prises");
    expect(testers).toContain("lifetime_studio");
    expect(testers).toContain("insert into public.comp_plan_emails (email, plan) values ('arganne.photos@gmail.com','studio') on conflict (email) do update set plan = excluded.plan;");
    expect(testers).toContain("ne pas appliquer");
    const rollback = readFileSync("supabase/rollbacks/20270102190000_beta_tester_program.sql", "utf8");
    expect(rollback).toContain("drop table if exists public.beta_feedback");
    const applications = readFileSync("supabase/migrations/20270102191000_tester_applications.sql", "utf8");
    expect(applications).toContain("tester_applications");
    expect(applications).toContain("purge_tester_applications");
    expect(applications).toContain("ne pas appliquer");
    const paying = readFileSync("supabase/migrations/20270102192000_paying_subscriber_count.sql", "utf8");
    expect(paying).toContain("founder_paying_count");
    expect(paying).toContain("vendor_account_is_admin");
    expect(paying).toContain("admin_emails");
    expect(paying).toContain("subscriber_kpi_counts");
    expect(paying).toContain("status = 'tester'");
    expect(paying).toContain("ne pas appliquer");
    const payingRollback = readFileSync("supabase/rollbacks/20270102192000_paying_subscriber_count.sql", "utf8");
    expect(payingRollback).toContain("drop function if exists public.subscriber_kpi_counts");
    const seats = readFileSync("supabase/migrations/20270102193000_founder_seats.sql", "utf8");
    expect(seats).toContain("claim_founder_seat");
    expect(seats).toContain("pg_advisory_xact_lock");
    expect(seats).toContain("founder_paying_count() >= 20");
    expect(seats).toContain("interval '30 days'");
    expect(seats).toContain("ne pas appliquer");
    const seatsRollback = readFileSync("supabase/rollbacks/20270102193000_founder_seats.sql", "utf8");
    expect(seatsRollback).toContain("drop table if exists public.founder_seats");
    const imports = readFileSync("supabase/migrations/20270102210000_client_import.sql", "utf8");
    expect(imports).toContain("undo_last_client_import");
    expect(imports).toContain("enable row level security");
    expect(imports).toContain("ne pas appliquer");
    const followups = readFileSync("supabase/migrations/20270102211000_vendor_followups.sql", "utf8");
    expect(followups).toContain("run_vendor_followups");
    expect(followups).toContain("confirmed_at is not null");
    expect(followups).toContain("'followup'");
    expect(followups).toContain("'lead', 'reminder', 'deposit', 'appointment', 'quote', 'message', 'document', 'invitation', 'followup'");
    const album = readFileSync("supabase/migrations/20270102212000_gallery_album_activity.sql", "utf8");
    expect(album).toContain("gallery_activity");
    expect(album).toContain("album_favorite_limit");
    expect(album).toContain("validate_album_selection");
    const rights = readFileSync("supabase/migrations/20270102213000_copyright_assignment.sql", "utf8");
    expect(rights).toContain("copyright_assignments");
    expect(rights).toContain("enable row level security");
    expect(rights).toContain("is_wedding_couple");
    expect(rights).toContain("ne pas appliquer");
    const filled = readFileSync("supabase/migrations/20270102232000_followup_couple_vars.sql", "utf8");
    expect(filled).toContain("followup_fill");
    expect(filled).toContain("{couple}");
    expect(filled).toContain("ne pas appliquer");
    const invited = readFileSync("supabase/migrations/20270102170000_invited_couple_mail.sql", "utf8");
    expect(invited).toContain("idempotency_key");
    expect(invited).toContain("recipient_email");
    expect(invited).toContain("add column if not exists");
    expect(invited).toContain("create unique index if not exists");
    expect(invited).toContain("'lead', 'reminder', 'deposit', 'appointment', 'quote', 'message'");
    expect(invited).not.toContain("drop not null");
    expect(invited).toContain("ne pas appliquer");
    const trace = readFileSync("supabase/migrations/20270102231000_invited_couple_mail_trace.sql", "utf8");
    expect(trace).toContain("alter column user_id drop not null");
    expect(trace).toContain("'document', 'invitation'");
    expect(trace).toContain("'lead', 'reminder', 'deposit', 'appointment', 'quote', 'message', 'document', 'invitation'");
    expect(trace).toContain("ne pas appliquer");
    const lines = readFileSync("supabase/migrations/20270102230100_quote_lines_catalog.sql", "utf8");
    expect(lines).toContain("quote_lines");
    expect(lines).toContain("copyright");
    expect(lines).toContain("enable row level security");
    const proofs = readFileSync("supabase/migrations/20270102230400_signature_proofs.sql", "utf8");
    expect(proofs).toContain("signature_proofs");
    expect(proofs).toContain("withdrawal_waiver");
    expect(proofs).toContain("pdf_sha256");
    expect(proofs).toContain("'beta_feedback'");
    expect(proofs).toContain("'contract_sent'");
    expect(proofs).toContain("'shift', 'alert', 'reminder', 'message'");
    const discounts = readFileSync("supabase/migrations/20270102230500_quote_discounts.sql", "utf8");
    expect(discounts).toContain("discount_cents");
    expect(discounts).toContain("discount_kind");
    expect(discounts).toContain("quote_line_net_cents");
    const draft = readFileSync("supabase/migrations/20270102233000_contract_draft_on_accept.sql", "utf8");
    expect(draft).toContain("create_contract_draft_on_accept");
    expect(draft).toContain("security definer");
    expect(draft).toContain("perform public.create_contract_draft_on_accept");
    expect(draft).toContain("grant execute on function public.respond_to_quote(uuid, boolean, text) to authenticated, service_role");
    expect(draft).toContain("grant execute on function public.create_contract_draft_on_accept(uuid) to authenticated, service_role");
    expect(draft).toContain("if line_count > 0 then");
    const trialMonth = readFileSync("supabase/migrations/20270102220000_trial_one_month.sql", "utf8");
    expect(trialMonth).toContain("interval '1 month'");
    expect(trialMonth).toContain("on conflict (vendor_id) do nothing");
    expect(trialMonth).toContain("trial_started_at + interval '1 month'");
    expect(trialMonth).toContain("trial_ends_at > now()");
    expect(trialMonth).toContain("ne pas appliquer");
    expect(trialMonth).toContain("supabase/rollbacks/20270102220000_trial_one_month.sql");
    const founderSwitch = readFileSync("supabase/migrations/20270102221000_founder_testers_switch_offer.sql", "utf8");
    expect(founderSwitch).toContain("claim_founder_seat");
    expect(founderSwitch).toContain("coalesce(bill.beta_tester, false) = false");
    expect(founderSwitch).toContain("trial_started_at is null and coalesce(bill.beta_tester, false) = false");
    expect(founderSwitch).toContain("service_role");
    expect(founderSwitch).toContain("switch_offers");
    expect(founderSwitch).toContain("switch_offer_until");
    expect(founderSwitch).toContain("ne pas appliquer");
    expect(founderSwitch).toContain("supabase/rollbacks/20270102221000_founder_testers_switch_offer.sql");
    const trialRollback = readFileSync("supabase/rollbacks/20270102220000_trial_one_month.sql", "utf8");
    expect(trialRollback).toContain("interval '14 days'");
    const switchRollback = readFileSync("supabase/rollbacks/20270102221000_founder_testers_switch_offer.sql", "utf8");
    expect(switchRollback).toContain("drop table if exists public.switch_offers");
    expect(switchRollback).toContain("trial_started_at is null and coalesce(bill.beta_tester, false) = false");
    const billingPeriod = readFileSync("supabase/migrations/20270102180000_vendor_billing_period.sql", "utf8");
    expect(billingPeriod).toContain("drop function if exists public.sync_own_vendor_billing(jsonb)");
    expect(billingPeriod).not.toContain("create or replace function public.sync_own_vendor_billing");
    expect(billingPeriod).not.toContain("grant execute on function public.sync_own_vendor_billing");
    expect(billingPeriod).toContain("revoke insert, update, delete on public.vendor_billing from anon, authenticated");
    expect(billingPeriod).not.toContain("founder_paying_count");
    expect(billingPeriod).not.toContain("tester_until");
    expect(billingPeriod).not.toContain("free_until");
    expect(billingPeriod).not.toContain("comped");
    const billingInterval = readFileSync("supabase/migrations/20270102222000_billing_interval.sql", "utf8");
    expect(billingInterval).toContain("billing_interval");
    expect(billingInterval).toContain("ne pas appliquer");
    expect(billingInterval).toContain("supabase/rollbacks/20270102222000_billing_interval.sql");
    const intervalRollback = readFileSync("supabase/rollbacks/20270102222000_billing_interval.sql", "utf8");
    expect(intervalRollback).toContain("drop column if exists billing_interval");
    const billingPolicies = [...sql.matchAll(/create policy (\w+) on public\.vendor_billing\b([\s\S]*?);/g)];
    expect(billingPolicies.map((match) => match[1])).toEqual(["vendor_billing_select"]);
    expect(billingPolicies[0]?.[2]).toMatch(/for select/i);
    expect(billingPolicies[0]?.[2]).not.toMatch(/for (update|insert|delete|all)/i);
    expect(sql).toContain("grant select on public.vendor_billing to authenticated");
    expect(sql).not.toMatch(/grant\s+(insert|update|delete|all)[^;]*on public\.vendor_billing to (anon|authenticated)/i);
  });

  it("keeps vendor billing writes on the service role", () => {
    const sync = readFileSync("src/server/stripe-sync.ts", "utf8");
    const webhook = readFileSync("src/app/api/stripe/webhook/route.ts", "utf8");
    expect(sync).toContain("serviceClient()");
    expect(sync).not.toContain("sync_own_vendor_billing");
    expect(sync).not.toContain("@/lib/supabase/server");
    expect(sync).toContain("vendor === input.vendorId");
    expect(sync).toContain("sessionCustomer === input.customerId");
    expect(webhook).toContain("serviceClient()");
    expect(webhook).toContain('admin.from("vendor_billing").update');
    expect(webhook).toContain("claimFounderSeatIfNeeded");
    const page = readFileSync("src/app/(chrome)/abonnement/page.tsx", "utf8");
    expect(page).not.toContain("revalidatePath");
    expect(sql).not.toContain("sync_own_vendor_billing(p_patch");
  });

  it("does not embed a shared access code", () => {
    expect(sql.toLowerCase()).not.toContain("access_code");
    expect(sql).not.toMatch(/password\s+text/i);
  });

  it("ferme les fonctions cron et le TRUNCATE anon", () => {
    const isolation = readFileSync("supabase/migrations/20270102200000_isolation_cron_storage.sql", "utf8");
    expect(isolation).toContain("revoke all on function public.run_due_reminders()");
    expect(isolation).toContain("grant execute on function public.due_day_briefs(date) to service_role");
    expect(isolation).toContain("revoke truncate, trigger, references");
    expect(isolation).toContain("is_wedding_member(public.storage_wedding_id(object_name))");
    expect(isolation).toContain("vendor_media_authenticated_read");
    expect(isolation).toContain("drop policy if exists vendor_media_public_read");
    expect(isolation).toContain("add column if not exists beta_tester boolean not null default false");
    expect(isolation).toContain("bill.trial_started_at is null and coalesce(bill.beta_tester, false) = false");
    expect(isolation).toContain("current_user in ('postgres', 'service_role', 'supabase_admin')");
  });
});

