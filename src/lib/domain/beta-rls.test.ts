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
});
