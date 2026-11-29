import { describe, expect, it } from "vitest";
import { findOverlaps, planBackwards, type BeautySlot } from "./beauty";

const slots: BeautySlot[] = [
  { id: "1", person: "Jeanne", service: "hair", durationMin: 45, stylist: "Léa", startsAt: null },
  { id: "2", person: "Marie", service: "hair", durationMin: 60, stylist: "Léa", startsAt: null },
  { id: "3", person: "Marie", service: "makeup", durationMin: 45, stylist: "Inès", startsAt: null },
];

describe("planning beauté", () => {
  it("cale chaque ligne pour finir à l'heure du départ", () => {
    const planned = planBackwards("15:00", slots);
    expect(planned.find((slot) => slot.id === "2")?.startsAt).toBe("14:00");
    expect(planned.find((slot) => slot.id === "1")?.startsAt).toBe("13:15");
    expect(planned.find((slot) => slot.id === "3")?.startsAt).toBe("14:15");
  });

  it("signale un chevauchement pour la même personne", () => {
    const planned = planBackwards("15:00", slots);
    const messages = findOverlaps(planned).map((overlap) => overlap.message);
    expect(messages.some((message) => message.startsWith("Marie"))).toBe(true);
  });
});
