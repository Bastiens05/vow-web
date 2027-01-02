import { describe, expect, it } from "vitest";
import {
  coupleNotifyPlan,
  emailAlreadyDelivered,
  invitationFollowPath,
  invitationThenPath,
  invitationTokenFromNext,
} from "./couple-notify";

const token = "a".repeat(64);

describe("notifications couple invité", () => {
  it("envoie le devis et le message à l'invitation tant que le couple n'a pas rejoint", () => {
    expect(
      coupleNotifyPlan({
        coupleMemberIds: [],
        pendingInvites: [{ email: "lea@example.com", token }],
      }),
    ).toEqual({ mode: "invites", invites: [{ email: "lea@example.com", token }] });
  });

  it("passe aux membres dès que le couple a rejoint, sans garder l'invitation", () => {
    expect(
      coupleNotifyPlan({
        coupleMemberIds: ["couple-1"],
        pendingInvites: [{ email: "lea@example.com", token }],
      }),
    ).toEqual({ mode: "members", memberIds: ["couple-1"] });
  });

  it("n'envoie rien sans membre ni invitation", () => {
    expect(coupleNotifyPlan({ coupleMemberIds: [], pendingInvites: [] })).toEqual({ mode: "none" });
  });

  it("fait atterrir le lien sur l'invitation puis le devis ou le message", () => {
    expect(invitationThenPath(token, "/mariage/w1/documents")).toBe(
      `/invitation/${token}?next=${encodeURIComponent("/mariage/w1/documents")}`,
    );
    expect(invitationTokenFromNext(`/invitation/${token}?next=${encodeURIComponent("/mariage/w1/messages")}`)).toBe(token);
    expect(invitationFollowPath(`/invitation/${token}?next=${encodeURIComponent("/mariage/w1/messages")}`, "w1")).toBe(
      "/mariage/w1/messages",
    );
    expect(invitationFollowPath(`/invitation/${token}?next=${encodeURIComponent("https://evil.example")}`, "w1")).toBe(
      "/mariage/w1",
    );
  });

  it("considère un e-mail déjà pris en charge comme un doublon", () => {
    expect(emailAlreadyDelivered("sent")).toBe(true);
    expect(emailAlreadyDelivered("delivered")).toBe(true);
    expect(emailAlreadyDelivered("pending")).toBe(true);
    expect(emailAlreadyDelivered("logged")).toBe(false);
    expect(emailAlreadyDelivered(null)).toBe(false);
  });
});
