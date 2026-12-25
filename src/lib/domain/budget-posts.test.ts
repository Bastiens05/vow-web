import { describe, expect, it } from "vitest";
import { budgetSnapshot, commitmentCents, missingTradePosts, openDues, remainingCents, type BudgetPostView } from "./budget-posts";

const traiteur: BudgetPostView = {
  id: "1",
  category: "caterer",
  label: "Traiteur",
  plannedCents: 1_000_000,
  actualCents: 0,
  deposits: [
    { id: "a", amountCents: 250_000, dueOn: "2026-06-01", paidOn: "2026-05-02" },
    { id: "b", amountCents: 250_000, dueOn: "2026-09-01", paidOn: null },
  ],
};

describe("budget du couple", () => {
  it("prend le réel dès qu'il est saisi, sinon le prévu", () => {
    expect(commitmentCents({ plannedCents: 1_000_000, actualCents: 0 })).toBe(1_000_000);
    expect(commitmentCents({ plannedCents: 1_000_000, actualCents: 800_000 })).toBe(800_000);
  });

  it("calcule le reste à payer et la progression des acomptes", () => {
    expect(remainingCents(traiteur)).toBe(750_000);
    const snap = budgetSnapshot([
      traiteur,
      { ...traiteur, id: "2", label: "Photographe", plannedCents: 200_000, actualCents: 180_000, deposits: [] },
    ]);
    expect(snap.plannedCents).toBe(1_200_000);
    expect(snap.actualCents).toBe(180_000);
    expect(snap.paidCents).toBe(250_000);
    expect(snap.commitmentCents).toBe(1_180_000);
    expect(snap.remainingCents).toBe(930_000);
    expect(snap.percent).toBe(21);
    expect(budgetSnapshot([]).percent).toBe(0);
  });

  it("liste les échéances encore ouvertes", () => {
    expect(openDues([traiteur])).toEqual([
      { postId: "1", label: "Traiteur", amountCents: 250_000, dueOn: "2026-09-01" },
    ]);
  });

  it("prépare un poste par métier ajouté, sans doublon", () => {
    expect(missingTradePosts(["photographer"], ["dj", "dj", "photographer", "cake", "inconnu"]).map((post) => post.label)).toEqual([
      "Pâtissier",
      "DJ / Musicien",
    ]);
  });
});
