import { describe, expect, it } from "vitest";
import { encodeMessageBody, publicNoticeBody, TEAM_MARK } from "./message-codec";

describe("notification text", () => {
  it("hides team markers and storage paths from couples", () => {
    const body = encodeMessageBody({
      text: "Les photos sont prêtes",
      team: true,
      file: { path: "wedding-id/user-id/secret-photo.jpg", name: "secret-photo.jpg", mime: "image/jpeg" },
    });
    expect(body).toContain(TEAM_MARK);
    expect(publicNoticeBody(body)).toBe("Les photos sont prêtes");
    expect(publicNoticeBody(body)).not.toContain("equipe");
    expect(publicNoticeBody(body)).not.toContain("wedding-id");
    expect(publicNoticeBody("Nouveau message")).toBe("Nouveau message");
    expect(publicNoticeBody(`${TEAM_MARK}`)).toBe("Nouveau message");
  });
});
