export type RsvpMark = "present" | "absent" | "attente";

export function rsvpLabel(mark: RsvpMark): string {
  if (mark === "present") return "Présent";
  if (mark === "absent") return "Absent";
  return "En attente";
}

function nameKey(value: string): string {
  return value.trim().toLocaleLowerCase("fr").replace(/\s+/g, " ");
}

export function rsvpForGuest(name: string, answers: readonly { full_name: string; attending: boolean }[]): RsvpMark {
  const key = nameKey(name);
  const match = answers.find((answer) => nameKey(answer.full_name) === key);
  if (!match) return "attente";
  return match.attending ? "present" : "absent";
}

/** Sans consentement, le régime et les allergies ne sont pas conservés. */
export function rsvpHealthFields(input: { consent: boolean; diet: string; allergies: string }): {
  diet: string;
  allergies: string;
  storedDiet: string;
} {
  if (!input.consent) return { diet: "", allergies: "", storedDiet: "" };
  const diet = input.diet.trim().slice(0, 200);
  const allergies = input.allergies.trim().slice(0, 200);
  const storedDiet = [diet, allergies ? `Allergies : ${allergies}` : ""].filter(Boolean).join(" · ").slice(0, 200);
  return { diet, allergies, storedDiet };
}

export function rsvpTotals(marks: readonly RsvpMark[]): { present: number; absent: number; attente: number } {
  return {
    present: marks.filter((mark) => mark === "present").length,
    absent: marks.filter((mark) => mark === "absent").length,
    attente: marks.filter((mark) => mark === "attente").length,
  };
}
