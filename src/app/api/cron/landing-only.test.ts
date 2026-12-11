import { afterEach, describe, expect, it } from "vitest";

const routes = [
  ["reminders", () => import("./reminders/route")],
  ["deposits", () => import("./deposits/route")],
  ["weather", () => import("./weather/route")],
  ["anniversaries", () => import("./anniversaries/route")],
  ["briefs", () => import("./briefs/route")],
  ["cashflow", () => import("./cashflow/route")],
  ["deliveries", () => import("./deliveries/route")],
] as const;

const saved = {
  LANDING_ONLY: process.env.LANDING_ONLY,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  WEATHER_ALERTS_ENABLED: process.env.WEATHER_ALERTS_ENABLED,
};

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("crons en vitrine", () => {
  it("répond tout de suite sans clés Supabase", async () => {
    process.env.LANDING_ONLY = "1";
    process.env.WEATHER_ALERTS_ENABLED = "true";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    for (const [name, load] of routes) {
      const { GET } = await load();
      const response = await GET();
      expect(response.status, name).toBe(200);
      expect(await response.json(), name).toEqual({ ok: true, skipped: true });
    }
  });

  it("garde le refus Supabase sur vow-web quand les clés manquent", async () => {
    delete process.env.LANDING_ONLY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const { GET } = await import("./reminders/route");
    const response = await GET();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false });
  });
});
