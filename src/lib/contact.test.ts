import { describe, expect, it } from "vitest";
import { CONTACT, CONTACT_EMAIL, SUPPORT_EMAIL, supportMessage } from "./contact";

describe("contact addresses", () => {
  it("uses one public address", () => {
    expect(CONTACT).toEqual({
      contact: "contact@ringlink.fr",
      support: "contact@ringlink.fr",
    });
    expect(CONTACT_EMAIL).toBe("contact@ringlink.fr");
    expect(SUPPORT_EMAIL).toBe(CONTACT_EMAIL);
  });

  it("points a support message at the contact address", () => {
    expect(supportMessage("L'envoi a échoué. Réessayez.")).toBe(
      "L'envoi a échoué. Réessayez. Si cela continue, écrivez à contact@ringlink.fr.",
    );
    expect(supportMessage("Écrivez à contact@ringlink.fr.")).toBe("Écrivez à contact@ringlink.fr.");
  });
});
