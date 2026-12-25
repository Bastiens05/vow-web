import { describe, expect, it } from "vitest";
import { COPILOT_DEMO_NOTE, demoCopilotPreview, isCopilotAction, takeCopilotTurn } from "./copilot";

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

  it("stops after the session limit", () => {
    const user = `limit-${Date.now()}`;
    for (let index = 0; index < 20; index += 1) expect(takeCopilotTurn(user, 1_000)).toBe(true);
    expect(takeCopilotTurn(user, 1_000)).toBe(false);
    expect(takeCopilotTurn(user, 1_000 + 60 * 60 * 1000)).toBe(true);
  });
});
