import { describe, expect, it } from "vitest";
import { canDeliver, canEditBeauty, canSeeBeauty, canSeeDiets, canSeeMusicPlaylist, canSeeSeating, canSeeSeatingDiets, canSeeShots, canSeeSheet, offerExample, pratiqueLabel, sheetsFor } from "./trades";

describe("sheetsFor", () => {
  it("gives the couple every sheet", () => {
    expect(sheetsFor("couple", null)).toEqual(["practical", "photos", "guests", "music"]);
  });

  it("gives the photographer groups, not guests", () => {
    expect(canSeeSheet("vendor", "photographer", "photos")).toBe(true);
    expect(canSeeSheet("vendor", "photographer", "guests")).toBe(false);
    expect(canSeeSheet("vendor", "videographer", "photos")).toBe(true);
  });

  it("gives the caterer and the venue the guest list, not group photos", () => {
    expect(canSeeSheet("vendor", "caterer", "guests")).toBe(true);
    expect(canSeeSheet("vendor", "caterer", "photos")).toBe(false);
    expect(canSeeSheet("vendor", "venue", "guests")).toBe(true);
  });

  it("keeps the gallery to the couple and the photo trades", () => {
    expect(canDeliver("couple", null)).toBe(true);
    expect(canDeliver("vendor", "photographer")).toBe(true);
    expect(canDeliver("vendor", "videographer")).toBe(true);
    expect(canDeliver("vendor", "caterer")).toBe(false);
    expect(canDeliver("vendor", "planner")).toBe(false);
  });

  it("lets the planner see everything and the DJ only the addresses", () => {
    expect(sheetsFor("vendor", "planner")).toEqual(["practical", "photos", "guests", "music"]);
    expect(sheetsFor("vendor", "dj")).toEqual(["practical", "music"]);
    expect(canSeeSheet("vendor", "florist", "music")).toBe(false);
    expect(canSeeSheet("vendor", "florist", "photos")).toBe(false);
  });

  it("keeps diets to the couple, the caterer and the pastry chef", () => {
    expect(canSeeDiets("couple", null)).toBe(true);
    expect(canSeeDiets("vendor", "caterer")).toBe(true);
    expect(canSeeDiets("vendor", "cake")).toBe(true);
    expect(canSeeDiets("vendor", "venue")).toBe(false);
    expect(canSeeDiets("vendor", "planner")).toBe(false);
    expect(canSeeDiets("vendor", "dj")).toBe(false);
    expect(canSeeDiets("vendor", "photographer")).toBe(false);
    expect(canSeeDiets("vendor", "florist")).toBe(false);
  });

  it("keeps the seating plan to the couple, the caterer, the venue and the planner", () => {
    expect(canSeeSeating("couple", null)).toBe(true);
    expect(canSeeSeating("vendor", "caterer")).toBe(true);
    expect(canSeeSeating("vendor", "venue")).toBe(true);
    expect(canSeeSeating("vendor", "planner")).toBe(true);
    expect(canSeeSeating("vendor", "cake")).toBe(false);
    expect(canSeeSeating("vendor", "dj")).toBe(false);
    expect(canSeeSeating("vendor", "photographer")).toBe(false);
    expect(canSeeSeatingDiets("couple", null)).toBe(true);
    expect(canSeeSeatingDiets("vendor", "caterer")).toBe(true);
    expect(canSeeSeatingDiets("vendor", "venue")).toBe(false);
    expect(canSeeSeatingDiets("vendor", "planner")).toBe(false);
    expect(canSeeShots("couple", null)).toBe(true);
    expect(canSeeShots("vendor", "photographer")).toBe(true);
    expect(canSeeShots("vendor", "videographer")).toBe(true);
    expect(canSeeShots("vendor", "dj")).toBe(false);
    expect(canSeeShots("vendor", "caterer")).toBe(false);
    expect(canSeeBeauty("couple", null)).toBe(true);
    expect(canEditBeauty("vendor", "hair")).toBe(true);
    expect(canEditBeauty("vendor", "makeup")).toBe(true);
    expect(canEditBeauty("vendor", "beauty")).toBe(true);
    expect(canSeeBeauty("vendor", "photographer")).toBe(true);
    expect(canEditBeauty("vendor", "photographer")).toBe(false);
    expect(canSeeBeauty("vendor", "dj")).toBe(false);
  });

  it("keeps the song list to the couple and the DJ", () => {
    expect(canSeeMusicPlaylist("couple", null)).toBe(true);
    expect(canSeeMusicPlaylist("vendor", "dj")).toBe(true);
    expect(canSeeMusicPlaylist("vendor", "planner")).toBe(false);
    expect(canSeeMusicPlaylist("vendor", "photographer")).toBe(false);
  });
});

describe("offer examples", () => {
  it("follows the trade and never invents a price", () => {
    expect(offerExample("dj")).toBe("Soirée dansante");
    expect(offerExample("caterer")).toBe("Repas");
    expect(offerExample(null)).toBe("Prestation");
    expect(offerExample("florist")).not.toBe("Reportage journée");
  });
});

describe("pratiqueLabel", () => {
  it("names the tab after the trade", () => {
    expect(pratiqueLabel("vendor", "photographer")).toBe("Groupes");
    expect(pratiqueLabel("vendor", "caterer")).toBe("Invités");
    expect(pratiqueLabel("vendor", "dj")).toBe("Musique");
    expect(pratiqueLabel("couple", null)).toBe("Pratique");
  });
});
