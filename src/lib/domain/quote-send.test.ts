import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("envoi de devis sans couple", () => {
  it("bloque l'envoi et renvoie vers l'invitation", () => {
    const action = readFileSync("src/server/actions/ledger.ts", "utf8");
    const page = readFileSync("src/app/(chrome)/dossiers/page.tsx", "utf8");
    expect(action).toContain("devis=couple-manquant");
    expect(action).toContain('eq("member_role", "couple")');
    expect(page).toContain("Le devis reste en brouillon");
    expect(page).toContain("Inviter le couple");
  });
});
