import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("textes légaux Jojo", () => {
  it("rétablit l'autorisation photo complète et la phrase de retrait", () => {
    const page = readFileSync("src/app/(chrome)/mariage/[id]/autorisations/page.tsx", "utf8");
    expect(page).toContain("Vous pouvez modifier ou retirer votre choix à tout moment, depuis cette page.");
    expect(page).toContain("article 9 du Code civil");
    expect(page).toContain("Mes autorisations photos");
    expect(page).toContain("Retirer mon autorisation");
  });

  it("rétablit la transparence de l'agent et la phrase de validation", () => {
    const form = readFileSync("src/components/settings/ai-settings-form.tsx", "utf8");
    expect(form).toContain("L&apos;agent propose, vous validez toujours avant tout envoi.");
    expect(form).not.toContain("Aucune promesse plus large");
    expect(form).toContain("Google Gemini 2.5 Flash");
    expect(form).toContain("Enregistré");
  });

  it("rétablit l'essai et les tarifs à l'inscription", () => {
    const flow = readFileSync("src/components/auth/auth-flow.tsx", "utf8");
    expect(flow).toContain("Essayez Ringlink Pro pendant 14 jours");
    expect(flow).toContain("Commencer mon essai gratuit de 14 jours");
    expect(flow).toContain("Les couples utilisent Ringlink gratuitement.");
    expect(flow).toContain("Créer mon espace gratuit");
  });
});
