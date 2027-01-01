import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("notification de devis", () => {
  it("annonce un devis à accepter, pas un nouveau message", () => {
    const sql = readFileSync("supabase/migrations/20270101211000_notify_couple_quote.sql", "utf8");
    const action = readFileSync("src/server/actions/ledger.ts", "utf8");
    expect(sql).toContain("Nouveau devis à accepter");
    expect(sql).toContain("notify_couple_quote");
    expect(action).toContain('rpc("notify_couple_quote"');
    expect(action).not.toContain("est disponible dans Documents");
  });
});
