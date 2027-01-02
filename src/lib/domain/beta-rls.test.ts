import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/20270102150000_beta_tester_program.sql", "utf8");

describe("RLS programme testeurs", () => {
  it("isole les retours : le testeur voit les siens, l'admin voit tout", () => {
    expect(sql).toContain("alter table public.beta_feedback enable row level security");
    expect(sql).toContain("policy beta_feedback_select");
    expect(sql).toContain("user_id = (select auth.uid()) or public.is_admin()");
    expect(sql).toContain("policy beta_feedback_insert");
    expect(sql).toContain("p.beta_tester");
  });

  it("réserve invitations, révocation et plafond aux administrateurs", () => {
    expect(sql).toContain("if uid is null or not public.is_admin()");
    expect(sql).toContain("revoke_beta_tester_invite");
    expect(sql).toContain("expires_at <= now()");
    expect(sql).toContain("status = 'created'");
    expect(sql).toContain("for update");
  });

  it("garde le texte légal de candidature et la case non précochée", () => {
    const form = readFileSync("src/components/marketing/tester-application-form.tsx", "utf8");
    expect(form).toContain("Vos données servent uniquement à étudier votre candidature au programme testeurs Ringlink.");
    expect(form).toContain("Elles sont supprimées 6 mois après la fin du programme si vous n&apos;êtes pas retenu.");
    expect(form).toContain("Politique de confidentialité");
    expect(form).not.toContain("defaultChecked");
    expect(form).not.toContain("newsletter");
    const cron = readFileSync("src/app/api/cron/trial/route.ts", "utf8");
    expect(cron).toContain("purgeExpiredTesterApplications");
  });

  it("compte uniquement les abonnements payants dans founder_paying_count", () => {
    const paying = readFileSync("supabase/migrations/20270102170000_paying_subscriber_count.sql", "utf8");
    expect(paying).toContain("coalesce(b.comped, false) = false");
    expect(paying).toContain("vendor_account_is_admin");
    expect(paying).toContain("from public.admins");
    expect(paying).toContain("from public.admin_emails");
    expect(paying).toContain("b.status = 'tester'");
  });

  it("attribue les places fondateurs de façon atomique au paiement", () => {
    const seats = readFileSync("supabase/migrations/20270102180000_founder_seats.sql", "utf8");
    expect(seats).toContain("pg_advisory_xact_lock(87201420)");
    expect(seats).toContain("select public.founder_paying_count()");
    expect(seats).toContain("enable row level security");
  });
});
