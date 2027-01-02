import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("envoi du devis", () => {
  it("n'enveloppe plus le client Supabase, qui cassait la mise à jour du statut", () => {
    const client = readFileSync("src/lib/supabase/server.ts", "utf8");
    expect(client).toContain("raw-server");
    expect(client).not.toContain("wrapReadOnlyClient");
  });

  it("signale un échec d'envoi au lieu de rester silencieux", () => {
    const action = readFileSync("src/server/actions/ledger.ts", "utf8");
    expect(action).toContain("envoi=erreur");
    expect(action).toContain('.select("id")');
    const page = readFileSync("src/app/(chrome)/dossiers/page.tsx", "utf8");
    expect(page).toContain("Le devis n'a pas pu être envoyé");
  });
});
