import { describe, expect, it } from "vitest";
import { messagesListHref, messagesTabShouldReplace, threadBackHref } from "./messages-nav";

const weddingId = "11111111-1111-4111-8111-111111111111";

describe("onglet Messages", () => {
  it("ouvre la liste du prestataire, même dans un dossier ou une discussion", () => {
    expect(
      messagesListHref({ role: "vendor", actingAsCouple: false, primaryWeddingId: null, openedWeddingId: weddingId }),
    ).toBe("/messages");
    expect(
      messagesListHref({ role: "vendor", actingAsCouple: false, primaryWeddingId: null, openedWeddingId: null }),
    ).toBe("/messages");
  });

  it("ouvre la liste du couple, sans le fil actif", () => {
    expect(
      messagesListHref({ role: "couple", actingAsCouple: false, primaryWeddingId: weddingId, openedWeddingId: weddingId }),
    ).toBe(`/mariage/${weddingId}/messages`);
  });

  it("ramène la flèche retour vers la liste", () => {
    expect(threadBackHref({ role: "vendor", actingAsCouple: false, weddingId })).toBe("/messages");
    expect(threadBackHref({ role: "couple", actingAsCouple: false, weddingId })).toBe(`/mariage/${weddingId}/messages`);
  });

  it("remplace l'URL quand la discussion est dans la query", () => {
    expect(messagesTabShouldReplace(`/mariage/${weddingId}/messages`, "?avec=abc", `/mariage/${weddingId}/messages`)).toBe(true);
    expect(messagesTabShouldReplace(`/mariage/${weddingId}/messages`, "", `/mariage/${weddingId}/messages`)).toBe(false);
    expect(messagesTabShouldReplace(`/mariage/${weddingId}`, "?avec=abc", "/messages")).toBe(false);
  });
});
