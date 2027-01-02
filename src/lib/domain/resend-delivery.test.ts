import { describe, expect, it } from "vitest";
import {
  deliveryStatusFromResendEvent,
  providerMessageIdFromResendEvent,
  warningDeliveryCountsAsSent,
} from "./resend-delivery";

describe("livraison Resend", () => {
  it("mappe delivered, bounced et complained", () => {
    expect(deliveryStatusFromResendEvent("email.delivered")).toBe("delivered");
    expect(deliveryStatusFromResendEvent("email.bounced")).toBe("bounced");
    expect(deliveryStatusFromResendEvent("email.complained")).toBe("complained");
    expect(deliveryStatusFromResendEvent("email.opened")).toBeNull();
  });

  it("lit l'identifiant fournisseur sans exposer le destinataire", () => {
    expect(providerMessageIdFromResendEvent({ email_id: " 56761188-7520-42d8-8898-ff6fc54ce618 ", to: ["a@b.c"] })).toBe(
      "56761188-7520-42d8-8898-ff6fc54ce618",
    );
    expect(providerMessageIdFromResendEvent({ email_id: "" })).toBeNull();
  });

  it("compte sent et delivered comme preuve, jamais bounced", () => {
    expect(warningDeliveryCountsAsSent("sent", "msg_1")).toBe(true);
    expect(warningDeliveryCountsAsSent("delivered", "msg_1")).toBe(true);
    expect(warningDeliveryCountsAsSent("bounced", "msg_1")).toBe(false);
    expect(warningDeliveryCountsAsSent("complained", "msg_1")).toBe(false);
    expect(warningDeliveryCountsAsSent("logged", null)).toBe(false);
  });
});
