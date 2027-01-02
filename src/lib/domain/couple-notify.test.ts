import { describe, expect, it } from "vitest";
import {
  coupleMailDebouncePrefix,
  coupleMailDebouncedEvent,
  coupleMailIdempotencyKey,
  parseCoupleMailIdempotencyKey,
  coupleMailOutboxKind,
  coupleMessageHref,
  coupleNotifyPlan,
  emailAlreadyDelivered,
  invitationFollowPath,
  invitationThenPath,
  invitationTokenFromNext,
  messageEmailDebounced,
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
    expect(
      invitationFollowPath(
        `/invitation/${token}?next=${encodeURIComponent(coupleMessageHref("w1", "vendor-1"))}`,
        "w1",
      ),
    ).toBe("/mariage/w1/messages?avec=vendor-1&fil=vendor-1");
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

  it("déduplique par événement et destinataire, et espace les e-mails de fil", () => {
    expect(coupleMailIdempotencyKey("quote_sent", "q1:sent", "Lea@Example.com")).toBe("quote_sent:q1:sent:lea@example.com");
    expect(parseCoupleMailIdempotencyKey("new_message:w1:m2:lea@example.com")).toEqual({
      eventType: "new_message",
      eventKey: "w1:m2",
      email: "lea@example.com",
    });
    expect(coupleMessageHref("w1", "vendor-1")).toBe("/mariage/w1/messages?avec=vendor-1&fil=vendor-1");
    expect(messageEmailDebounced(new Date(Date.now() - 60_000).toISOString())).toBe(true);
    expect(messageEmailDebounced(new Date(Date.now() - 16 * 60_000).toISOString())).toBe(false);
  });

  it("espace les messages et les documents par mariage, et réarme après 15 minutes", () => {
    expect(coupleMailDebouncedEvent("new_message")).toBe(true);
    expect(coupleMailDebouncedEvent("document_requested")).toBe(true);
    expect(coupleMailDebouncedEvent("quote_sent")).toBe(false);
    expect(coupleMailDebouncePrefix("new_message", "w1")).toBe("new_message:w1:");
    expect(coupleMailDebouncePrefix("new_message", "w2")).toBe("new_message:w2:");
    expect(coupleMailOutboxKind("document_requested")).toBe("document");
    expect(coupleMailOutboxKind("invitation_sent")).toBe("invitation");
    expect(messageEmailDebounced(new Date(Date.now() - 16 * 60_000).toISOString())).toBe(false);
  });
});
