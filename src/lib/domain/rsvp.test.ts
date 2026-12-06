import { describe, expect, it } from "vitest";
import { rsvpForGuest, rsvpLabel, rsvpTotals } from "./rsvp";

describe("rsvp des invités", () => {
  const answers = [
    { full_name: "Léa Martin", attending: true },
    { full_name: "Hugo Bernard", attending: false },
  ];

  it("affiche présent, absent ou en attente, et les totaux", () => {
    const marks = ["Léa Martin", "Hugo Bernard", "Camille"].map((name) => rsvpForGuest(name, answers));
    expect(marks.map(rsvpLabel)).toEqual(["Présent", "Absent", "En attente"]);
    expect(rsvpTotals(marks)).toEqual({ present: 1, absent: 1, attente: 1 });
  });
});
