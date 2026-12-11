import { describe, expect, it } from "vitest";
import { receivedReply } from "./reply";

const dj = "dj-1";

describe("receivedReply", () => {
  it("ne propose rien sans message reçu", () => {
    expect(
      receivedReply({
        role: "couple",
        userId: "couple",
        messages: [],
        vendorName: () => "DJ Vito Sound",
      }),
    ).toBeNull();
    expect(
      receivedReply({
        role: "couple",
        userId: "couple",
        messages: [{ authorId: "couple", vendorUserId: dj }],
        vendorName: () => "DJ Vito Sound",
      }),
    ).toBeNull();
  });

  it("répond au dernier message reçu", () => {
    expect(
      receivedReply({
        role: "couple",
        userId: "couple",
        messages: [
          { authorId: dj, vendorUserId: dj },
          { authorId: "couple", vendorUserId: dj },
        ],
        vendorName: () => "DJ Vito Sound",
      }),
    ).toEqual({ vendorUserId: dj, name: "DJ Vito Sound" });
    expect(
      receivedReply({
        role: "vendor",
        userId: dj,
        messages: [{ authorId: "couple", vendorUserId: dj }],
        vendorName: () => "DJ Vito Sound",
      }),
    ).toEqual({ vendorUserId: dj, name: "les mariés" });
  });
});
