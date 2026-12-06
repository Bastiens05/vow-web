import { describe, expect, it } from "vitest";
import { nextPreparation, retroDrafts, retroPeriod, retroProgress, shiftWeddingDate, templateDueUpdates } from "./retro";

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
  });

  it("prend la prochaine tâche à venir, ou la plus en retard", () => {
    const tasks = [
      { title: "Lieu 2025", dueOn: "2025-03-01", done: false },
      { title: "Menu", dueOn: "2026-12-20", done: false },
      { title: "Fait", dueOn: "2026-12-01", done: true },
    ];
    expect(nextPreparation(tasks, "2026-12-06")).toEqual({ title: "Menu", dueOn: "2026-12-20", late: false });
    expect(nextPreparation([{ title: "Lieu 2025", dueOn: "2025-03-01", done: false }], "2026-12-06")).toEqual({
      title: "Lieu 2025",
      dueOn: "2025-03-01",
      late: true,
    });
  });

  it("recale les tâches du modèle sur la date du mariage", () => {
    const drafts = retroDrafts("2026-12-13", []);
    const venue = drafts.find((task) => task.key === "venue");
    expect(venue?.dueOn).toBe("2025-12-13");
    expect(
      templateDueUpdates(
        [{ id: "1", sourceKey: "venue", dueOn: "2025-01-01", done: false }],
        drafts,
      ),
    ).toEqual([{ id: "1", dueOn: venue?.dueOn }]);
    expect(retroProgress([{ done: true }, { done: false }, { done: true }])).toEqual({ done: 2, total: 3 });
  });
});
