import { describe, expect, it } from "vitest";
import { CONTACT, CONTACT_EMAIL, SUPPORT_EMAIL, supportMessage } from "./contact";

describe("contact addresses", () => {
  it("keeps the official contact and the support alias in one constant", () => {
    expect(CONTACT).toEqual({
      contact: "contact@ringlink.fr",
      support: "support@ringlink.fr",
    });
    expect(CONTACT_EMAIL).toBe(CONTACT.contact);
    expect(SUPPORT_EMAIL).toBe(CONTACT.support);
  });

  it("points a support message at the support alias", () => {
    expect(supportMessage("L'envoi a échoué. Réessayez.")).toBe(
      "L'envoi a échoué. Réessayez. Si cela continue, écrivez à support@ringlink.fr.",
    );
    expect(supportMessage("Écrivez à support@ringlink.fr.")).toBe("Écrivez à support@ringlink.fr.");
  });
});
