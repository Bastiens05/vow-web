import { describe, expect, it } from "vitest";
import { factsFromVendor, guideShouldOpen, guideStepNumber, initialGuideStep, profileScore, sectionComplete, type ProfileFacts } from "./onboarding";

const now = Date.parse("2026-12-05T20:00:00.000Z");

function facts(patch: Partial<ProfileFacts> = {}): ProfileFacts {
  return {
    category: "photographer",
    businessName: "Atelier Lumière",
    city: "Bordeaux",
    zone: "",
    logoPath: null,
    photoCount: 0,
    startingPriceCents: null,
    contactEmail: "",
    contactPhone: "",
    website: "",
    instagram: "",
    description: "",
    published: false,
    createdAt: "2026-12-05T18:00:00.000Z",
    ...patch,
  };
}

describe("profile score", () => {
  it("asks for the logo once the name and the city are set", () => {
    const score = profileScore(facts());
    expect(score.next?.action).toBe("Ajoutez votre logo");
    expect(score.percent).toBe(29);
  });

  it("reaches 100 when every guided field is filled", () => {
    const score = profileScore(
      facts({
        logoPath: "a/logo.jpg",
        photoCount: 2,
        startingPriceCents: 180000,
        website: "https://atelier.fr",
        contactPhone: "0600000000",
      }),
    );
    expect(score.percent).toBe(100);
    expect(score.next).toBeNull();
  });
});

describe("guide opening", () => {
  it("opens only while the signup is unfinished", () => {
    expect(guideShouldOpen({ cookie: null, facts: facts({ businessName: "", category: "" }), now })).toBe(true);
    expect(guideShouldOpen({ cookie: null, facts: facts(), now })).toBe(false);
    expect(guideShouldOpen({ cookie: "activite", facts: facts(), now })).toBe(false);
    expect(guideShouldOpen({ cookie: "done", facts: facts(), now })).toBe(false);
    expect(guideShouldOpen({ cookie: "photos", facts: facts({ createdAt: "2020-01-01T00:00:00.000Z", businessName: "", description: "déjà rempli largement assez" }), now })).toBe(true);
  });

  it("leaves an older, already filled profile alone", () => {
    expect(
      guideShouldOpen({
        cookie: null,
        facts: facts({ createdAt: "2024-01-01T00:00:00.000Z", logoPath: "a/logo.jpg" }),
        now,
      }),
    ).toBe(false);
  });

  it("resumes the requested step", () => {
    expect(initialGuideStep("metier", "tarif", facts())).toBe("tarif");
    expect(initialGuideStep("photos", null, facts())).toBe("photos");
    expect(guideStepNumber("apercu")).toBe(5);
  });
});

describe("sections", () => {
  it("marks identity and zone done, and photos still open", () => {
    const sections = sectionComplete(facts());
    expect(sections.identite).toBe(true);
    expect(sections.zone).toBe(true);
    expect(sections.photos).toBe(false);
    expect(factsFromVendor(null, 0)).toBeNull();
  });
});
