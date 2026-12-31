import { describe, expect, it } from "vitest";
import { vendorGreetingName, vendorHomeModel, vendorSpaceTitle, vendorWeddingTradeRow } from "./vendor-space";

const weddingId = "ac7f5c8d-4d7a-42ff-ae97-66f51f135cba";

describe("espaces prestataires", () => {
  it("salue par le prénom, sinon par le studio, jamais par le seul nom de famille", () => {
    expect(vendorGreetingName("Camille Moreau", "Atelier Lumière")).toBe("Camille");
    expect(vendorGreetingName("Sellier", "Sellier Bastien")).toBe("Bastien");
    expect(vendorGreetingName("Sellier", "Bastien.S photo")).toBe("Bastien");
    expect(vendorGreetingName("Sellier Bastien", "Sellier Bastien")).toBe("Bastien");
    expect(vendorGreetingName("Sellier", "Studio Lumière")).toBe("Studio Lumière");
    expect(vendorGreetingName("Sellier", "Sellier")).toBe("Sellier");
  });

  it("réutilise l'espace photographe pour le photographe et le vidéaste", () => {
    expect(vendorSpaceTitle("photographer")).toBe("Espace photographe et vidéaste");
    expect(vendorSpaceTitle("videographer")).toBe("Espace photographe et vidéaste");
    const photo = vendorHomeModel({
      category: "photographer",
      weddingId,
      upcomingCount: 2,
    });
    expect(photo.shortcuts.map((item) => item.label)).toEqual(["Agent", "Messages", "Galerie", "Devis"]);
    expect(photo.shortcuts.find((item) => item.label === "Galerie")?.href).toBe("/galerie");
    expect(photo.rows.map((item) => item.label)).toEqual([
      "Mes mariages",
      "Dossiers",
      "Comptabilité",
      "Marketing",
      "Avis",
      "Paiements",
      "Administratif",
    ]);
    expect(photo.rows.map((item) => item.label)).not.toContain("Comptes confiés");
    expect(photo.rows.map((item) => item.label)).not.toContain("Agent");
    expect(photo.rows.map((item) => item.label)).not.toContain("Galerie");
    expect(photo.rows.map((item) => item.label)).not.toContain("Devis & factures");
    expect(photo.rows.map((item) => item.label)).not.toContain("URSSAF");
    expect(photo.rows.find((item) => item.label === "Comptabilité")?.href).toBe("/comptabilite");
    expect(photo.rows.find((item) => item.label === "Comptabilité")?.detail).toContain("URSSAF");
    expect(photo.rows[0]?.href).toBe("/mariages");
    expect(photo.rows[0]?.detail).toBe("2 mariages à venir");
    expect(photo.rows.map((item) => item.label)).not.toContain("Prochains mariages");
  });

  it("adapte l'accueil DJ, traiteur et fleuriste sans galerie de livraison", () => {
    const dj = vendorHomeModel({ category: "dj", weddingId, upcomingCount: 1 });
    const caterer = vendorHomeModel({ category: "caterer", weddingId, upcomingCount: 0 });
    const florist = vendorHomeModel({ category: "florist", weddingId, upcomingCount: 3 });
    const kept = ["Mes mariages", "Dossiers", "Comptabilité", "Marketing", "Avis", "Paiements", "Administratif"];
    expect(dj.spaceTitle).toBe("Espace DJ");
    expect(dj.shortcuts.map((item) => item.label)).toEqual(["Agent", "Messages", "Musique", "Devis"]);
    expect(dj.shortcuts.find((item) => item.label === "Musique")?.href).toBe("/musique");
    expect(dj.shortcuts.find((item) => item.label === "Devis")?.href).toBe("/mariages");
    expect(dj.rows.map((item) => item.label)).toEqual(kept);
    expect(dj.rows.map((item) => item.label)).not.toContain("Galerie");
    expect(dj.rows.map((item) => item.label)).not.toContain("Musique");
    expect(dj.rows.map((item) => item.label)).not.toContain("URSSAF");
    expect(dj.rows.map((item) => item.label)).not.toContain("Comptes confiés");
    expect(caterer.spaceTitle).toBe("Espace traiteur");
    expect(caterer.shortcuts.find((item) => item.label === "Invités")?.href).toBe("/invites");
    expect(caterer.rows.map((item) => item.label)).toEqual(kept);
    expect(caterer.rows.map((item) => item.label)).not.toContain("Invités");
    expect(florist.spaceTitle).toBe("Espace fleuriste");
    expect(florist.shortcuts.find((item) => item.label === "Fleurs")?.href).toBe("/fleurs");
    expect(florist.rows.map((item) => item.label)).toEqual(kept);
    expect(florist.rows.map((item) => item.label)).not.toContain("Compositions");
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
