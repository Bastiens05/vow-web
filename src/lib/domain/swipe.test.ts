import { describe, expect, it } from "vitest";
import { SWIPE_COMMIT_RATIO, SWIPE_REVEAL_PX, swipeCommitPx, swipeDecision, swipeRestOffset } from "./swipe";

describe("swipeDecision", () => {
  const row = 340;

  it("keeps reveal and commit apart", () => {
    for (const width of [280, 320, 340, 360]) {
      expect(swipeCommitPx(width)).toBeGreaterThan(SWIPE_REVEAL_PX);
      expect(swipeCommitPx(width)).toBe(Math.round(width * SWIPE_COMMIT_RATIO));
    }
  });

  it("opens on a short swipe and does not run the action", () => {
    for (const distance of [56, 72, 80, 112]) {
      expect(swipeDecision(-distance, row, false)).toBe("open-end");
      expect(swipeRestOffset(swipeDecision(-distance, row, true))).toBe(-112);
      expect(swipeDecision(distance, row, true)).toBe("open-start");
    }
    expect(swipeDecision(80, row, false)).toBe("close");
  });

  it("closes under the reveal threshold", () => {
    expect(swipeDecision(-(SWIPE_REVEAL_PX - 1), row, true)).toBe("close");
    expect(swipeDecision(SWIPE_REVEAL_PX - 1, row, true)).toBe("close");
    expect(swipeRestOffset("close")).toBe(0);
  });

  it("runs the action only past 60% of the row", () => {
    const commit = swipeCommitPx(row);
    expect(swipeDecision(-(commit - 1), row, true)).toBe("open-end");
    expect(swipeDecision(-commit, row, true)).toBe("commit-end");
    expect(swipeDecision(commit, row, true)).toBe("commit-start");
    expect(swipeRestOffset("commit-end")).toBeNull();
    expect(swipeRestOffset("commit-start")).toBeNull();
  });
});
