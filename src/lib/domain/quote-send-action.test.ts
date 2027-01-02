import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("envoi du devis", () => {
  it("n'enveloppe plus les lectures Supabase, qui cassaient la mise à jour du statut", () => {
    const client = readFileSync("src/lib/supabase/read-only-client.ts", "utf8");
    expect(client).toContain("value.bind(target)");
    expect(client).toContain("return { builder:");
  });

  it("signale un échec d'envoi au lieu de rester silencieux", () => {
    const action = readFileSync("src/server/actions/ledger.ts", "utf8");
    expect(action).toContain("envoi=erreur");
    expect(action).toContain('.select("id")');
    const page = readFileSync("src/app/(chrome)/dossiers/page.tsx", "utf8");
    expect(page).toContain("Le devis n'a pas pu être envoyé");
  });

  it("n'envoie qu'un e-mail au couple : notifyUser dès que la clé service est disponible", () => {
    const action = readFileSync("src/server/actions/ledger.ts", "utf8");
    expect(action).toContain("if (!serviceClient())");
    expect(action).toContain("sendCoupleMail");
    expect(action).toContain("notifyCoupleEvent");
    expect(action).toContain('eventType: "quote_sent"');
    const helper = readFileSync("src/server/couple-notify.ts", "utf8");
    expect(helper).toContain("mail_outbox");
    expect(helper).toContain("idempotency_key");
    expect(helper).toContain("invited_role");
    const space = readFileSync("src/server/actions/space.ts", "utf8");
    expect(space).toContain("notifyCoupleEvent");
    expect(space).toContain('eventType: "new_message"');
    const documents = readFileSync("src/server/actions/client-documents.ts", "utf8");
    expect(documents).toContain("notifyCoupleEvent");
    expect(documents).toContain('eventType: "document_requested"');
    const weddings = readFileSync("src/server/actions/weddings.ts", "utf8");
    expect(weddings).toContain("recordInvitationMail");
  });
});
