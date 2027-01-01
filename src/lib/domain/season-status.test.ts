import { describe, expect, it } from "vitest";
import { seasonWeddingLabel, seasonWeddingTone } from "./season-status";

describe("libellé Ma saison", () => {
  it("n'affiche pas Signé avant l'acceptation du devis", () => {
    expect(seasonWeddingLabel([])).toBe("En cours");
    expect(seasonWeddingLabel(["draft"])).toBe("Devis en cours");
    expect(seasonWeddingLabel(["sent"])).toBe("Devis envoyé");
    expect(seasonWeddingLabel(["accepted"])).toBe("Signé");
    expect(seasonWeddingTone([])).toBe("prospect");
    expect(seasonWeddingTone(["sent"])).toBe("option");
    expect(seasonWeddingTone(["invoiced"])).toBe("signed");
  });
});
