import { describe, expect, it } from "vitest";
import { VENDOR_CATEGORIES, LEGACY_CATEGORIES } from "./categories";
import { cleanQuickReplies, defaultQuickReplies } from "./quick-replies";

describe("réponses rapides", () => {
  it("propose au photographe les trois formules demandées, entre 3 et 5", () => {
    const replies = defaultQuickReplies("photographer");
    expect(replies.length).toBeGreaterThanOrEqual(3);
    expect(replies.length).toBeLessThanOrEqual(5);
    expect(replies).toContain("Merci, je vous confirme l'heure");
    expect(replies).toContain("Voici votre galerie");
    expect(replies).toContain("Pouvez-vous compléter le questionnaire ?");
  });

  it("reste entre 3 et 5 pour chaque métier", () => {
    for (const category of [...VENDOR_CATEGORIES, ...LEGACY_CATEGORIES]) {
      const replies = defaultQuickReplies(category);
      expect(replies.length).toBeGreaterThanOrEqual(3);
      expect(replies.length).toBeLessThanOrEqual(5);
    }
    expect(defaultQuickReplies(null)).toHaveLength(3);
  });

  it("refuse une liste vide ou trop longue", () => {
    expect(cleanQuickReplies(["  "])).toEqual({ error: "Gardez entre une et cinq réponses." });
    expect(cleanQuickReplies(["Un", "Deux", "Trois", "Quatre", "Cinq", "Six"])).toEqual({
      error: "Gardez entre une et cinq réponses.",
    });
    expect(cleanQuickReplies(["  Merci  "])).toEqual({ replies: ["Merci"] });
  });
});
