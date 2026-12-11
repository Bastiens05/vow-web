import { describe, expect, it } from "vitest";
import { jourStatuses } from "./jour-status";

const times = ["16:00", "17:00", "19:30", "23:00"];

describe("jour statuses", () => {
  it("keeps 23:00 after 16:00 when the clock is still in the afternoon", () => {
    const badges = jourStatuses(times, 14 * 60 + 37, true, 0);
    expect(badges.map((badge) => badge.label)).toEqual(["À venir", "À venir", "À venir", "À venir"]);
  });

  it("marks only the started step as current", () => {
    const badges = jourStatuses(times, 18 * 60, true, 0);
    expect(badges.map((badge) => badge.label)).toEqual(["Terminé", "En cours", "À venir", "À venir"]);
  });

  it("does not finish 23:00 before it starts", () => {
    const badges = jourStatuses(times, 20 * 60, true, 0);
    expect(badges[3]?.label).toBe("À venir");
    expect(badges[2]?.label).toBe("En cours");
  });
});
