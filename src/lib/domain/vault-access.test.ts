import { describe, expect, it } from "vitest";
import { canReadVendorVaultFile } from "./vault-access";

describe("canReadVendorVaultFile", () => {
  it("lets the vendor read a private file and hides it from the couple", () => {
    expect(
      canReadVendorVaultFile({
        viewerId: "vendor",
        ownerUserId: "vendor",
        viewerIsCoupleOf: () => false,
        shares: [],
      }),
    ).toBe(true);
    expect(
      canReadVendorVaultFile({
        viewerId: "couple",
        ownerUserId: "vendor",
        viewerIsCoupleOf: () => true,
        shares: [],
      }),
    ).toBe(false);
  });

  it("lets the couple read a file shared with the wedding, not a file shared with someone else", () => {
    expect(
      canReadVendorVaultFile({
        viewerId: "couple",
        ownerUserId: "vendor",
        viewerIsCoupleOf: (weddingId) => weddingId === "w1",
        shares: [{ recipientUserId: null, weddingId: "w1" }],
      }),
    ).toBe(true);
    expect(
      canReadVendorVaultFile({
        viewerId: "couple",
        ownerUserId: "vendor",
        viewerIsCoupleOf: () => true,
        shares: [{ recipientUserId: "other-vendor", weddingId: "w1" }],
      }),
    ).toBe(false);
  });
});
