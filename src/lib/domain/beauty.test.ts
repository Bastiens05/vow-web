import { describe, expect, it } from "vitest";
import { findOverlaps, planBackwards, type BeautySlot } from "./beauty";

const slots: BeautySlot[] = [
  { id: "1", person: "Jeanne", service: "hair", durationMin: 45, stylist: "Léa", startsAt: null },
  { id: "2", person: "Marie", service: "hair", durationMin: 60, stylist: "Léa", startsAt: null },
  { id: "3", person: "Marie", service: "makeup", durationMin: 45, stylist: "Inès", startsAt: null },
];

describe("planning beauté", () => {
  it("enchaîne coiffure puis maquillage, et les clientes d'une même coiffeuse", () => {
    const planned = planBackwards("15:00", slots);
    expect(planned.find((slot) => slot.id === "3")?.startsAt).toBe("14:15");
    expect(planned.find((slot) => slot.id === "2")?.startsAt).toBe("13:15");
    expect(planned.find((slot) => slot.id === "1")?.startsAt).toBe("12:30");
    expect(findOverlaps(planned)).toEqual([]);
  });

  it("respecte l'ordre maquillage puis coiffure", () => {
    const planned = planBackwards("15:00", [slots[2], slots[1]].filter((slot): slot is BeautySlot => Boolean(slot)), "makeup_then_hair");
    expect(planned.find((slot) => slot.id === "2")?.startsAt).toBe("14:00");
    expect(planned.find((slot) => slot.id === "3")?.startsAt).toBe("13:15");
  });

  it("signale un chevauchement dès que les heures se croisent", () => {
    const messages = findOverlaps([
      { id: "a", person: "Marie", service: "hair", durationMin: 60, stylist: "Léa", startsAt: "14:00" },
      { id: "b", person: "Marie", service: "makeup", durationMin: 45, stylist: "Inès", startsAt: "14:30" },
    ]).map((overlap) => overlap.message);
    expect(messages.some((message) => message.startsWith("Marie"))).toBe(true);
  });
});
