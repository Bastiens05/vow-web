import { afterEach, describe, expect, it, vi } from "vitest";

const setSession = vi.fn();
const landingPath = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { setSession: (...args: unknown[]) => setSession(...args) },
  }),
}));

vi.mock("@/lib/env", () => ({
  getPublicSupabaseEnv: () => ({ url: "https://example.supabase.co", key: "anon" }),
}));

vi.mock("@/server/auth-landing", () => ({
  landingPath: (...args: unknown[]) => landingPath(...args),
}));

const { POST } = await import("./route");

afterEach(() => {
  vi.clearAllMocks();
});

describe("auth/session fragment", () => {
  it("pose la session à partir des jetons du fragment", async () => {
    setSession.mockResolvedValue({ error: null });
    landingPath.mockResolvedValue("/mariage/w1");
    const response = await POST(
      new Request("https://ringlink.fr/auth/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          access_token: "access",
          refresh_token: "refresh",
          next: "/invitation/" + "b".repeat(64),
        }),
      }),
    );
    expect(setSession).toHaveBeenCalledWith({ access_token: "access", refresh_token: "refresh" });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ next: "/mariage/w1" });
  });
});
