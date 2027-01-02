/** Extra top offset so floating header icons sit below the trial banner. */
export function trialNotifyOffset(bannerHeight: number): number {
  if (!Number.isFinite(bannerHeight) || bannerHeight <= 0) return 0;
  return Math.round(bannerHeight);
}
