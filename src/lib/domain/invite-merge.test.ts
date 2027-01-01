import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("invitation couple sans fusion", () => {
  const sql = readFileSync("supabase/migrations/20270101210000_accept_invitation_no_merge.sql", "utf8");

  it("ajoute le couple au mariage invité sans fusionner ni réécrire un autre mariage", () => {
    expect(sql).toContain("create or replace function public.accept_invitation");
    expect(sql).toContain("insert into public.wedding_members");
    expect(sql).toContain("return invite.wedding_id");
    expect(sql).not.toContain("merge_weddings");
    expect(sql).not.toContain("partner_one_name");
    expect(sql).not.toContain("delete from public.weddings");
  });
});
