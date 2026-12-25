import { describe, expect, it } from "vitest";
import { formatFrenchDateInput, frenchDateToIso, isoToFrench, weddingDateMessage } from "@/lib/domain/french-date";

describe("French date", () => {
  it("reads jj/mm/aaaa", () => {
    expect(frenchDateToIso("03/12/2026")).toBe("2026-12-03");
    expect(frenchDateToIso("2026-12-03")).toBe("2026-12-03");
    expect(frenchDateToIso("31/02/2026")).toBeNull();
    expect(frenchDateToIso("12/03/2026")).toBe("2026-03-12");
    expect(frenchDateToIso("")).toBeNull();
    expect(isoToFrench("2026-12-03")).toBe("03/12/2026");
    expect(frenchDateToIso("12052027")).toBe("2027-05-12");
    expect(formatFrenchDateInput("12052027")).toBe("12/05/2027");
    expect(formatFrenchDateInput("2027-05-12")).toBe("12/05/2027");
    expect(weddingDateMessage("31/02/2027", "2026-12-05")).toBe("Indiquez une date réelle au format jj/mm/aaaa.");
    expect(weddingDateMessage("01/01/2020", "2026-12-05")).toBe("La date du mariage doit être aujourd'hui ou plus tard.");
  });
});
