import { describe, expect, it } from "vitest";
import { OFFERED_CATEGORIES } from "./categories";
import { circleContactIssue, parseCircleContacts, serializeCircleContacts, showsTradeSlices, slicesForTrade, tradeSees } from "./circle";

describe("cercle", () => {
  it("donne au traiteur les invités et les régimes, pas les photos", () => {
    expect(tradeSees("caterer", "invités")).toBe(true);
    expect(tradeSees("caterer", "régimes")).toBe(true);
    expect(tradeSees("caterer", "photos de groupe")).toBe(false);
    expect(tradeSees("caterer", "déroulé")).toBe(true);
  });

  it("donne au photographe les photos et les horaires, pas les régimes", () => {
    expect(tradeSees("photographer", "photos de groupe")).toBe(true);
    expect(tradeSees("photographer", "horaires")).toBe(true);
    expect(tradeSees("photographer", "régimes")).toBe(false);
  });

  it("donne au DJ les musiques et l'ouverture de bal", () => {
    expect(tradeSees("dj", "musiques")).toBe(true);
    expect(tradeSees("dj", "ouverture de bal")).toBe(true);
  });

  it("donne au lieu les horaires et le nombre d'invités", () => {
    expect(tradeSees("venue", "horaires")).toBe(true);
    expect(tradeSees("venue", "invités")).toBe(true);
    expect(tradeSees("venue", "régimes")).toBe(false);
  });

  it("réserve « Utile à votre métier » au prestataire", () => {
    expect(showsTradeSlices("vendor")).toBe(true);
    expect(showsTradeSlices("couple")).toBe(false);
  });

  it("laisse le couple tout voir", () => {
    expect(slicesForTrade(null)).toContain("régimes");
    expect(slicesForTrade(null)).toContain("musiques");
  });

  it("garde un contact libre hors des neuf métiers", () => {
    const raw = serializeCircleContacts([{ id: "1", name: "Mairie", trade: "Officiant", phone: "05 56 00 00 00" }]);
    expect(parseCircleContacts(raw)).toEqual([{ id: "1", name: "Mairie", trade: "Officiant", phone: "05 56 00 00 00" }]);
    expect((OFFERED_CATEGORIES as readonly string[]).includes("officiant")).toBe(false);
    expect(circleContactIssue({ name: "Mairie", trade: "Officiant", phone: "05 56 00 00 00" })).toBeNull();
    expect(circleContactIssue({ name: "", trade: "Officiant", phone: "" })).toMatch(/nom/);
  });
});
