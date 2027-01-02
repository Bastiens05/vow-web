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
});
