import { describe, expect, it } from "vitest";
import { COPILOT_DEMO_NOTE, consumeCopilotDraft, copilotDraftKey, demoCopilotPreview, isCopilotAction, takeCopilotTurn } from "./copilot";

describe("copilot", () => {
  it("accepts only the four vendor actions", () => {
    expect(isCopilotAction("messages")).toBe(true);
    expect(isCopilotAction("send")).toBe(false);
  });

  it("marks demo previews as examples", () => {
    const preview = demoCopilotPreview("reply", "Léa & Hugo");
    expect(preview.draft).toContain("devis");
    expect(COPILOT_DEMO_NOTE).toContain("démonstration");
  });

  it("places the proposed reply once, then clears the draft", () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      removeItem: (key: string) => {
        memory.delete(key);
      },
    };
    memory.set(copilotDraftKey("w1", "vendor-1"), "Bonjour, voici le devis.");
    expect(consumeCopilotDraft(storage, "w1", "vendor-1")).toBe("Bonjour, voici le devis.");
    expect(consumeCopilotDraft(storage, "w1", "vendor-1")).toBeNull();
    expect(memory.has(copilotDraftKey("w1", "vendor-1"))).toBe(false);
  });

  it("stops after the session limit", () => {
    const user = `limit-${Date.now()}`;
    for (let index = 0; index < 20; index += 1) expect(takeCopilotTurn(user, 1_000)).toBe(true);
    expect(takeCopilotTurn(user, 1_000)).toBe(false);
    expect(takeCopilotTurn(user, 1_000 + 60 * 60 * 1000)).toBe(true);
  });
});
