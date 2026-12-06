import { describe, expect, it } from "vitest";
import { knownPlaces, placeLine, placeSummary } from "./known-places";

describe("knownPlaces", () => {
  it("compte les adresses écrites quand aucun lieu n'est enregistré", () => {
    const places = knownPlaces({
      ceremony: "Mairie de Bordeaux",
      reception: "Château de la Louvière",
      stored: [],
    });
    expect(places).toEqual(["Mairie de Bordeaux", "Château de la Louvière"]);
    expect(placeLine(places)).toBe("Mairie de Bordeaux");
  });

  it("ne dit pas « à préciser » quand le mariage a déjà un nom de lieu", () => {
    expect(knownPlaces({ venueName: "Domaine des Pins", venueCity: "Pessac" })).toEqual(["Domaine des Pins · Pessac"]);
  });

  it("dédoublonne et ignore le nom du lieu dès qu'une adresse existe", () => {
    expect(
      knownPlaces({
        venueName: "Domaine",
        ceremony: "Mairie",
        reception: "mairie",
        stops: [{ address: "Mairie" }, { label: "Parking", address: "" }],
        stored: [{ label: "  Mairie  " }],
      }),
    ).toEqual(["Mairie", "Parking"]);
  });

  it("affiche les deux lieux saisis au lieu de « Lieu à préciser »", () => {
    const places = knownPlaces({
      venueName: "",
      venueCity: "",
      ceremony: "12 rue de l'Orangerie, Léognan",
      reception: "Château de la Louvière, Léognan",
      stored: [],
    });
    expect(placeSummary(places)).toBe("12 rue de l'Orangerie, Léognan · Château de la Louvière, Léognan");
    expect(placeSummary([])).toBeNull();
  });

  it("reste vide seulement quand rien n'est connu", () => {
    expect(knownPlaces({ venueName: "  ", ceremony: "", stops: [], stored: [] })).toEqual([]);
    expect(placeLine([])).toBeNull();
  });
});
