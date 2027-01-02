import { describe, expect, it } from "vitest";
import { DEFAULT_HERO_SRC, HERO_PHOTO_CAPTION, isHeroPhotoCaption, withoutHeroPhotos } from "./hero-photo";
import { fittedSize } from "./uploads";
import { HERO_PHOTO_MAX_EDGE } from "./hero-photo";

describe("hero photo", () => {
  it("garde la photo couple de la maquette comme image par défaut", () => {
    expect(DEFAULT_HERO_SRC).toBe("/mockup/couple.jpg");
  });

  it("sépare la photo d'accueil des photos de vitrine", () => {
    expect(isHeroPhotoCaption(HERO_PHOTO_CAPTION)).toBe(true);
    expect(isHeroPhotoCaption("Cérémonie")).toBe(false);
    expect(
      withoutHeroPhotos([
        { caption: HERO_PHOTO_CAPTION, id: "hero" },
        { caption: "", id: "vitrine" },
      ]).map((photo) => photo.id),
    ).toEqual(["vitrine"]);
  });

  it("réduit une photo d'accueil trop grande sans agrandir une petite image", () => {
    expect(fittedSize(4800, 3200, HERO_PHOTO_MAX_EDGE)).toEqual({ width: 2400, height: 1600 });
    expect(fittedSize(1200, 800, HERO_PHOTO_MAX_EDGE)).toEqual({ width: 1200, height: 800 });
  });
});
