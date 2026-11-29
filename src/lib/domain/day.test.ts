import { describe, expect, it } from "vitest";
import { addMinutesToTime, countdownLabel, currentAndNext, describeShift, minutesBetween } from "./day";

describe("addMinutesToTime", () => {
  it("adds half an hour", () => {
    expect(addMinutesToTime("20:00:00", 30)).toBe("20:30");
  });

  it("wraps past midnight", () => {
    expect(addMinutesToTime("23:50", 15)).toBe("00:05");
  });
});

describe("describeShift", () => {
  it("matches the wedding-day sentence", () => {
    expect(describeShift("Alexandre", "l'entrée en salle", 30, "20:30")).toBe(
      "Alexandre a décalé l'entrée en salle de 30 minutes, c'est désormais à 20h30.",
    );
  });

  it("uses the singular and the early direction", () => {
    expect(describeShift("Léa", "Cérémonie", -1, "15:59")).toBe(
      "Léa a avancé Cérémonie de 1 minute, c'est désormais à 15h59.",
    );
  });
});

describe("countdownLabel", () => {
  it("counts down to the next moment", () => {
    expect(countdownLabel(15 * 60, "15:12")).toBe("12 min");
    expect(countdownLabel(14 * 60, "15:05")).toBe("1 h 05");
  });
});

describe("currentAndNext", () => {
  const slots = [
    { title: "Préparatifs", startsAt: "10:00" },
    { title: "Cérémonie", startsAt: "15:00" },
    { title: "Cocktail", startsAt: "16:30" },
  ];

  it("keeps the current moment and the one after", () => {
    expect(currentAndNext(slots, 15 * 60 + 10, true)).toEqual({
      current: slots[1],
      next: slots[2],
    });
  });

  it("shows only the first moment before the wedding day", () => {
    expect(currentAndNext(slots, 15 * 60, false).next?.title).toBe("Préparatifs");
  });
});

describe("minutesBetween", () => {
  it("measures a delay", () => {
    expect(minutesBetween("20:00", "20:30")).toBe(30);
  });
});
