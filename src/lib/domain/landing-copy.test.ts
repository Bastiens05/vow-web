import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LANDING_COUPLE_FREE_LINE,
  LANDING_MARKETING_TITLE,
  LANDING_OBJECT_NAMES,
  LANDING_OPEN_CTA,
  LANDING_SCREEN_TITLES,
  LANDING_TRIAL_LINE,
} from "./landing-copy";

describe("textes de l'accueil public", () => {
  it("garde la structure et les formulations demandées", () => {
    const landing = readFileSync("src/components/marketing/landing.tsx", "utf8");
    expect(landing).toContain("LANDING_OPEN_CTA");
    expect(landing).toContain(LANDING_MARKETING_TITLE);
    expect(landing).toContain("vendorSignupHref");
    expect(landing).toContain("getImageProps");
    expect(landing).toContain("<picture>");
    expect(landing).toContain('media="(min-width: 900px)"');
    expect(landing).toContain("width: 2880");
    expect(landing).toContain("accueil-1440.webp");
    expect(landing).toContain("accueil-390.webp");
    expect(landing).not.toContain("Les alliances");
    expect(landing).not.toContain("L'appareil");
    expect(landing).not.toContain("Le casque");
    expect(landing).not.toContain("Défiler pour entrer");
    expect(landing).not.toContain("Les contenus restent en brouillon");
    expect(landing).not.toContain("Demandes\", \"Devis et factures\", \"Agenda");
    for (const name of LANDING_OBJECT_NAMES) expect(landing).toContain(`name: "${name}"`);
    for (const title of LANDING_SCREEN_TITLES) expect(landing).toContain(title);
    expect(LANDING_OPEN_CTA).toBe("Découvrir");
    expect(LANDING_TRIAL_LINE).toBe("14 jours d'essai Pro, sans carte bancaire");
    expect(LANDING_COUPLE_FREE_LINE).toBe("Gratuit pour les mariés, toujours");
  });
});
