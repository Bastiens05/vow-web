import { describe, expect, it } from "vitest";
import { retroDrafts, retroPeriod, retroProgress, shiftWeddingDate } from "./retro";

describe("retroplanning", () => {
  it("counts months and days back from the wedding", () => {
    expect(shiftWeddingDate("2027-06-19", 12)).toBe("2026-06-19");
    expect(shiftWeddingDate("2027-06-19", 9)).toBe("2026-09-19");
    expect(shiftWeddingDate("2027-06-19", 6)).toBe("2026-12-19");
    expect(shiftWeddingDate("2027-06-19", 2)).toBe("2027-04-19");
    expect(shiftWeddingDate("2027-06-19", 1)).toBe("2027-05-19");
    expect(shiftWeddingDate("2027-06-19", 0, 7)).toBe("2027-06-12");
  });

  it("keeps the venue and the seating plan, and adds a line only for a trade that joined", () => {
    const alone = retroDrafts("2027-06-19", []).map((task) => task.key);
    expect(alone).toEqual(["venue", "seating"]);
    const withTrades = retroDrafts("2027-06-19", ["photographer", "stationery", "caterer", "dj"]);
    expect(withTrades.map((task) => task.title)).toEqual([
      "Réserver le lieu",
      "Réserver le photographe",
      "Commander les faire-part",
      "Envoyer la liste des régimes au traiteur",
      "Plan de table",
      "Vérifier le déroulé avec le DJ",
    ]);
    expect(withTrades.find((task) => task.key === "dj")?.dueOn).toBe("2027-06-12");
  });

  it("puts an unfinished past task in retard and counts what is done", () => {
    expect(retroPeriod("2026-01-01", false, "2026-06-01")).toBe("late");
    expect(retroPeriod("2026-06-01", false, "2026-06-01")).toBe("week");
    expect(retroPeriod("2026-01-01", true, "2026-06-01")).toBe("done");
    expect(retroProgress([{ done: true }, { done: false }, { done: true }])).toEqual({ done: 2, total: 3 });
  });
});
