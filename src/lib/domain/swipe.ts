/** A short swipe opens the action. It does not run it. */
export const SWIPE_REVEAL_PX = 48;
/** Open action column, matching the `w-28` button. */
export const SWIPE_ACTION_PX = 112;
/** A long swipe past this share of the row runs the action. */
export const SWIPE_COMMIT_RATIO = 0.6;

export type SwipeDecision = "close" | "open-end" | "open-start" | "commit-end" | "commit-start";

/** Commit sits strictly past the reveal point, even on a narrow row. */
export function swipeCommitPx(rowWidth: number): number {
  const width = Number.isFinite(rowWidth) && rowWidth > 0 ? rowWidth : SWIPE_ACTION_PX * 2;
  return Math.max(SWIPE_REVEAL_PX + 1, Math.round(width * SWIPE_COMMIT_RATIO));
}

/**
 * `offsetPx` is the row's translation at release (negative opens Supprimer).
 * `canSwipeStart` is the Payé side. Reveal and commit are different distances.
 */
export function swipeDecision(offsetPx: number, rowWidth: number, canSwipeStart: boolean): SwipeDecision {
  const commit = swipeCommitPx(rowWidth);
  if (offsetPx <= -commit) return "commit-end";
  if (canSwipeStart && offsetPx >= commit) return "commit-start";
  if (offsetPx <= -SWIPE_REVEAL_PX) return "open-end";
  if (canSwipeStart && offsetPx >= SWIPE_REVEAL_PX) return "open-start";
  return "close";
}

/** Pixel offset to hold after release. `null` means the action runs. */
export function swipeRestOffset(decision: SwipeDecision): number | null {
  if (decision === "open-end") return -SWIPE_ACTION_PX;
  if (decision === "open-start") return SWIPE_ACTION_PX;
  if (decision === "close") return 0;
  return null;
}
