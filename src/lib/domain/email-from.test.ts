import { describe, expect, it } from "vitest";
import { parseEmailFrom } from "./email-from";

describe("parseEmailFrom", () => {
  it("accepte une adresse seule", () => {
    expect(parseEmailFrom("bonjour@ringlink.fr")).toEqual({
      email: "bonjour@ringlink.fr",
      name: null,
      formatted: "bonjour@ringlink.fr",
    });
  });

  it("accepte un nom d'affichage RINGLINK", () => {
    expect(parseEmailFrom("RINGLINK <bonjour@ringlink.fr>")).toEqual({
      email: "bonjour@ringlink.fr",
      name: "RINGLINK",
      formatted: "RINGLINK <bonjour@ringlink.fr>",
    });
  });

  it("accepte un nom entre guillemets et ignore les quotes d'environnement", () => {
    expect(parseEmailFrom('"RINGLINK" <bonjour@ringlink.fr>')).toMatchObject({
      name: "RINGLINK",
      formatted: "RINGLINK <bonjour@ringlink.fr>",
    });
    expect(parseEmailFrom('"RINGLINK <bonjour@ringlink.fr>"')).toMatchObject({
      formatted: "RINGLINK <bonjour@ringlink.fr>",
    });
  });

  it("refuse une valeur vide ou sans adresse", () => {
    expect(parseEmailFrom("")).toBeNull();
    expect(parseEmailFrom("RINGLINK")).toBeNull();
    expect(parseEmailFrom("RINGLINK <pas-une-adresse>")).toBeNull();
  });
});
