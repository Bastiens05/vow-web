import { describe, expect, it } from "vitest";
import { vendorHomeModel, vendorSpaceTitle, vendorWeddingTradeRow } from "./vendor-space";

const weddingId = "ac7f5c8d-4d7a-42ff-ae97-66f51f135cba";

describe("espaces prestataires", () => {
  it("réutilise l'espace photographe pour le photographe et le vidéaste", () => {
    expect(vendorSpaceTitle("photographer")).toBe("Espace photographe et vidéaste");
    expect(vendorSpaceTitle("videographer")).toBe("Espace photographe et vidéaste");
    const photo = vendorHomeModel({
      category: "photographer",
      weddingId,
      upcomingCount: 2,
      quoteDetail: "1 devis à valider",
    });
    expect(photo.shortcuts.map((item) => item.label)).toEqual(["Agent", "Messages", "Galerie", "Devis"]);
    expect(photo.rows.some((item) => item.label === "Galerie")).toBe(true);
    expect(photo.rows.find((item) => item.label === "Galerie")?.href).toBe("/galerie");
    expect(photo.shortcuts.find((item) => item.label === "Galerie")?.href).toBe("/galerie");
    expect(photo.rows.find((item) => item.label === "Agent")?.detail).toContain("même chez vous");
    expect(photo.rows.map((item) => item.label)).toEqual(
      expect.arrayContaining(["Agent", "Comptes confiés", "Dossiers", "URSSAF", "Comptabilité", "Marketing"]),
    );
  });

  it("adapte l'accueil DJ, traiteur et fleuriste sans galerie de livraison", () => {
    const dj = vendorHomeModel({ category: "dj", weddingId, upcomingCount: 1, quoteDetail: "Aucun devis en attente" });
    const caterer = vendorHomeModel({ category: "caterer", weddingId, upcomingCount: 0, quoteDetail: "Aucun devis en attente" });
    const florist = vendorHomeModel({ category: "florist", weddingId, upcomingCount: 3, quoteDetail: "Aucun devis en attente" });
    expect(dj.spaceTitle).toBe("Espace DJ");
    expect(dj.shortcuts.map((item) => item.label)).toContain("Agent");
    expect(dj.shortcuts.map((item) => item.label)).toContain("Musique");
    expect(dj.rows.map((item) => item.label)).toContain("Comptes confiés");
    expect(dj.rows.map((item) => item.label)).not.toContain("Galerie");
    expect(caterer.spaceTitle).toBe("Espace traiteur");
    expect(caterer.shortcuts.map((item) => item.label)).toContain("Invités");
    expect(florist.spaceTitle).toBe("Espace fleuriste");
    expect(florist.rows.map((item) => item.label)).toContain("Compositions");
    expect(florist.rows.map((item) => item.label)).not.toContain("Galerie");
  });

  it("réserve la galerie de mariage aux métiers photo", () => {
    expect(vendorWeddingTradeRow("photographer", weddingId)?.href).toBe(`/mariage/${weddingId}/galerie`);
    expect(vendorWeddingTradeRow("dj", weddingId)?.label).toBe("Musique");
    expect(vendorWeddingTradeRow("caterer", weddingId)?.label).toBe("Invités");
    expect(vendorWeddingTradeRow("florist", weddingId)?.label).toBe("Compositions");
    expect(vendorWeddingTradeRow("florist", weddingId)?.href).toBe(`/mariage/${weddingId}/pratique`);
  });
});
