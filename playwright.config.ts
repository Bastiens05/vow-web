import { readFileSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const port = 3000;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;

function pointsAtProduction(): boolean {
  if (process.env.PLAYWRIGHT_ALLOW_SIGNUP === "1") return false;
  try {
    return readFileSync(".env.local", "utf8").includes("hwrcmkvfuytviixqibzo.supabase.co");
  } catch {
    return false;
  }
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: pointsAtProduction()
    ? ["**/desktop-home.spec.ts", "**/messages-tab.spec.ts", "**/jour-offline.spec.ts", "**/og-image.spec.ts"]
    : undefined,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: process.env.PLAYWRIGHT_NO_SERVER
    ? undefined
    : {
        command: `SCREENSHOT_PREVIEWS=true npm run dev -- --hostname 127.0.0.1 --port ${port}`,
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
