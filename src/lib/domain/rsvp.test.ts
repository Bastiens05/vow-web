import { describe, expect, it } from "vitest";
import { rsvpForGuest, rsvpHealthFields, rsvpLabel, rsvpTotals } from "./rsvp";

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

  it("n'enregistre ni régime ni allergies sans la case de consentement", () => {
    expect(rsvpHealthFields({ consent: false, diet: "végétarien", allergies: "gluten" })).toEqual({
      diet: "",
      allergies: "",
      storedDiet: "",
    });
    expect(rsvpHealthFields({ consent: true, diet: "végétarien", allergies: "gluten" })).toEqual({
      diet: "végétarien",
      allergies: "gluten",
      storedDiet: "végétarien · Allergies : gluten",
    });
  });
});
