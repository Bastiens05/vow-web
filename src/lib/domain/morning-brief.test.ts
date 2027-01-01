import { describe, expect, it } from "vitest";
import { AGENT_ASSISTANT_DEFAULTS, AGENT_DOMAINS, resolveAssistantNames, sanitizeAssistantName } from "./agent-assistants";
import { agentChatStatus, draftWasSentAutomatically } from "./agent-chat-access";
import { morningBriefLines, quoteAwaitsCoupleSignature, quoteDossierHref } from "./morning-brief";

describe("morning brief", () => {
  it("builds linked lines from real counters and stays within five lines", () => {
    const lines = morningBriefLines({
      today: "2027-01-01",
      overdueInvoices: 1,
      overdueDeposits: 1,
      waitingRequests: 2,
      quotesWaiting: 1,
      nextWedding: { id: "w1", title: "Léa & Hugo", date: "2027-01-10", days: 9 },
      contentThisWeek: 1,
    });
    expect(lines).toHaveLength(5);
    expect(lines[0]).toMatchObject({ text: "2 paiements à relancer", href: "/dossiers" });
    expect(lines[1]?.href).toBe("/messages");
    expect(lines[3]?.href).toBe("/mariage/w1");
    expect(lines[4]?.href).toBe("/marketing?vue=publications");
  });

  it("omits empty lines and ignores a wedding beyond 14 days", () => {
    const lines = morningBriefLines({
      today: "2027-01-01",
      overdueInvoices: 0,
      overdueDeposits: 0,
      waitingRequests: 0,
      quotesWaiting: 1,
      nextWedding: { id: "w1", title: "Léa & Hugo", date: "2027-02-01", days: 31 },
      contentThisWeek: 0,
    });
    expect(lines).toEqual([{ id: "devis", text: "1 devis attend une signature", href: "/dossiers" }]);
  });

  it("opens the waiting quote in the vendor dossier", () => {
    const href = quoteDossierHref("w1", "q1");
    const lines = morningBriefLines({
      today: "2027-01-01",
      overdueInvoices: 0,
      overdueDeposits: 0,
      waitingRequests: 0,
      quotesWaiting: 1,
      quoteHref: href,
      nextWedding: null,
      contentThisWeek: 0,
    });
    expect(lines[0]?.href).toBe("/dossiers?mariage=w1&devis=q1");
  });

  it("counts only sent quotes whose wedding still exists", () => {
    const weddings = new Set(["w1"]);
    expect(quoteAwaitsCoupleSignature({ status: "sent", wedding_id: "w1" }, weddings)).toBe(true);
    expect(quoteAwaitsCoupleSignature({ status: "draft", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "accepted", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "signed", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "refused", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "declined", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "expired", wedding_id: "w1" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "sent", wedding_id: "gone" }, weddings)).toBe(false);
    expect(quoteAwaitsCoupleSignature({ status: "sent", wedding_id: null }, weddings)).toBe(false);
  });
});

describe("agent assistants", () => {
  it("keeps the three default first names in one constant", () => {
    expect(AGENT_ASSISTANT_DEFAULTS).toEqual({ finances: "Finances", prospection: "Prospection", contenu: "Contenu" });
    expect(AGENT_DOMAINS.map((domain) => domain.questions.length)).toEqual([3, 2, 2]);
  });

  it("trims names, caps them at 20 characters and strips HTML", () => {
    expect(sanitizeAssistantName("  <b>Camille</b>  ", "finances")).toBe("Camille");
    expect(sanitizeAssistantName("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "contenu")).toHaveLength(20);
    expect(sanitizeAssistantName("   ", "prospection")).toBe("Prospection");
    expect(resolveAssistantNames({ finances: "<i>Zoé</i>" }).finances).toBe("Zoé");
    expect(resolveAssistantNames(null).contenu).toBe("Contenu");
  });
});

describe("agent chat access", () => {
  it("returns 403 for a couple and never marks a draft as sent", () => {
    expect(agentChatStatus("couple")).toBe(403);
    expect(agentChatStatus("vendor")).toBe(200);
    expect(agentChatStatus(null)).toBe(401);
    expect(draftWasSentAutomatically()).toBe(false);
  });
});
