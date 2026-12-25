import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const script = path.resolve("scripts/vercel-ignore.mjs");

function ignoreExit(overrides: Record<string, string | undefined>): number | null {
  const env = { ...process.env };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
  const result = spawnSync(process.execPath, [script], { env, encoding: "utf8" });
  return result.status;
}

describe("vercel-ignore", () => {
  it("laisse vow-web construire main et les previews cursor, pas une prod hors main", () => {
    expect(ignoreExit({ LANDING_ONLY: undefined, VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" })).toBe(1);
    expect(ignoreExit({ LANDING_ONLY: undefined, VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "cursor/ringlink-landing-d5ec" })).toBe(0);
    expect(ignoreExit({ LANDING_ONLY: undefined, VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "cursor/ringlink-landing-d5ec" })).toBe(1);
    expect(ignoreExit({ LANDING_ONLY: undefined, VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature/other" })).toBe(0);
  });

  it("construit toujours la vitrine, quelle que soit la branche", () => {
    expect(ignoreExit({ LANDING_ONLY: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "cursor/ringlink-landing-d5ec" })).toBe(1);
    expect(ignoreExit({ LANDING_ONLY: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature/other" })).toBe(1);
  });
});
