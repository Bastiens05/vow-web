import { describe, expect, it } from "vitest";
import { ringlinkNightSpace } from "./night-space";

describe("ringlinkNightSpace", () => {
  it("opens the night theme for signed-in couple and vendor app pages", () => {
    expect(ringlinkNightSpace({ signedIn: true, path: "/mariage/abc" })).toBe(true);
    expect(ringlinkNightSpace({ signedIn: true, path: "/mariage/abc/devis" })).toBe(true);
    expect(ringlinkNightSpace({ signedIn: true, path: "/mariage/abc/messages" })).toBe(true);
    expect(ringlinkNightSpace({ signedIn: true, path: "/reglages" })).toBe(true);
    expect(ringlinkNightSpace({ signedIn: true, path: "/espace" })).toBe(true);
  });

  it("leaves public, auth and aperçu pages on their own styling", () => {
    expect(ringlinkNightSpace({ signedIn: true, path: "/" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: true, path: "/connexion" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: true, path: "/login" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: true, path: "/inscription" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: true, path: "/invitation/abc" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: false, path: "/mariage/abc" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: true, path: "/apercu/photographe" })).toBe(false);
    expect(ringlinkNightSpace({ signedIn: false, path: "/apercu/espace-couple" })).toBe(true);
  });
});
