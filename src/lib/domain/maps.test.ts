import { describe, expect, it } from "vitest";
import { appleDirectionsTo, appleDirectionsUrl, appleMapsUrl, googleDirectionsTo, googleDirectionsUrl, googleMapsUrl, itineraryQuery } from "./maps";

describe("maps", () => {
  it("builds Google and Apple links from an address", () => {
    expect(googleMapsUrl("Château, Léognan")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Ch%C3%A2teau%2C%20L%C3%A9ognan",
    );
    expect(appleMapsUrl("Château, Léognan")).toBe("https://maps.apple.com/?q=Ch%C3%A2teau%2C%20L%C3%A9ognan");
  });

  it("builds an itinerary between two addresses", () => {
    expect(googleDirectionsUrl("Mairie", "Château")).toBe(
      "https://www.google.com/maps/dir/?api=1&origin=Mairie&destination=Ch%C3%A2teau",
    );
    expect(appleDirectionsUrl("Mairie", "Château")).toBe(
      "https://maps.apple.com/?saddr=Mairie&daddr=Ch%C3%A2teau",
    );
  });

  it("envoie l'itinéraire vers l'adresse du couple, pas vers le seul nom de l'étape", () => {
    expect(
      itineraryQuery({
        step: "Orangerie",
        city: "Léognan",
        places: [{ label: "Réception", address: "12 rue de l'Orangerie, 33850 Léognan" }],
      }),
    ).toBe("12 rue de l'Orangerie, 33850 Léognan");
    expect(itineraryQuery({ step: "Orangerie", city: "Léognan" })).toBe("Orangerie, Léognan");
    expect(itineraryQuery({ step: "Orangerie" })).toBe("Orangerie");
    expect(
      itineraryQuery({
        step: "Suite",
        city: "Léognan",
        places: [{ label: "Réception", address: "Château de la Louvière, 33850 Léognan" }],
      }),
    ).toBe("Château de la Louvière, 33850 Léognan");
    expect(
      itineraryQuery({
        step: "Jardin des tilleuls, Léognan",
        places: [{ label: "Réception", address: "12 rue de l'Orangerie, 33850 Léognan" }],
      }),
    ).toBe("Jardin des tilleuls, Léognan");
  });

  it("opens directions to a single place instead of a search", () => {
    expect(googleDirectionsTo("Château")).toBe("https://www.google.com/maps/dir/?api=1&destination=Ch%C3%A2teau");
    expect(appleDirectionsTo("Château")).toBe("https://maps.apple.com/?daddr=Ch%C3%A2teau");
  });
});
