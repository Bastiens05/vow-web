import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  getPublicSupabaseEnv: () => ({ url: "https://example.supabase.co", key: "anon" }),
}));

const { GET } = await import("./route");

describe("auth/callback fragment", () => {
  it("sert une page cliente quand le retour n'a ni code ni token_hash", async () => {
    const response = await GET(new Request("https://ringlink.fr/auth/callback"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    const html = await response.text();
    expect(html).toContain("access_token");
    expect(html).toContain("refresh_token");
    expect(html).toContain("/auth/session");
    expect(html).not.toContain("/connexion?error=lien\", origin");
  });
});
