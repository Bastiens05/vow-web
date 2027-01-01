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
    expect(publicNoticeBody(body)).toBe("Les photos sont prêtes · secret-photo.jpg");
    expect(publicNoticeBody(body)).not.toContain("equipe");
    expect(publicNoticeBody(body)).not.toContain("wedding-id");
    expect(publicNoticeBody("Nouveau message")).toBe("Nouveau message");
    expect(publicNoticeBody(`${TEAM_MARK}`)).toBe("Nouveau message");
    expect(
      publicNoticeBody(
        "Camille : \u2063equipe\u2063Test V4 avec piece jointe\n\u2063fichier:e7abc1d4-2309-4d69-b539-c816ea663d85%2F9bad9909-b934-444b-9b60-d3b94de394a3%2F13c4656e-3d69-4a6f-84d7-aa7e66a",
      ),
    ).toBe("Camille : Test V4 avec piece jointe · Pièce jointe");
    expect(publicNoticeBody("fichier:e7abc1d4-%2Fdoc.pdf|contrat.pdf|application/pdf")).toBe("contrat.pdf");
  });

  it("keeps the word equipe when a person writes it", () => {
    expect(publicNoticeBody("L'equipe arrive à 14 h")).toBe("L'equipe arrive à 14 h");
    expect(publicNoticeBody(`${TEAM_MARK}L'equipe arrive à 14 h`)).toBe("L'equipe arrive à 14 h");
    expect(publicNoticeBody(`${TEAM_MARK}L'equipe arrive à 14 h`)).not.toContain(TEAM_MARK);
  });
});
