import { afterEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
const getUser = vi.fn();
const landingPath = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      verifyOtp: (...args: unknown[]) => verifyOtp(...args),
      getUser: (...args: unknown[]) => getUser(...args),
    },
  }),
}));

vi.mock("@/lib/env", () => ({
  getPublicSupabaseEnv: () => ({ url: "https://example.supabase.co", key: "anon" }),
}));

vi.mock("@/server/auth-landing", () => ({
  landingPath: (...args: unknown[]) => landingPath(...args),
}));

const { GET } = await import("./route");

afterEach(() => {
  vi.clearAllMocks();
});

describe("auth/confirm", () => {
  it("refuse un lien sans token_hash", async () => {
    const response = await GET(new Request("https://ringlink.fr/auth/confirm?type=signup"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/connexion?error=lien");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("vérifie le hashed_token côté serveur puis redirige vers le fil", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    landingPath.mockResolvedValue("/mariage/w1/messages?avec=v1&fil=v1");
    const next = "/invitation/" + "a".repeat(64) + "?next=" + encodeURIComponent("/mariage/w1/messages?avec=v1&fil=v1");
    const response = await GET(
      new Request(
        `https://ringlink.fr/auth/confirm?token_hash=hashed-token&type=signup&next=${encodeURIComponent(next)}`,
      ),
    );
    expect(verifyOtp).toHaveBeenCalledWith({ type: "signup", token_hash: "hashed-token" });
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      `https://ringlink.fr/mot-de-passe?next=${encodeURIComponent("/mariage/w1/messages?avec=v1&fil=v1")}`,
    );
  });

  it("redirige vers la connexion si verifyOtp échoue", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    getUser.mockResolvedValue({ data: { user: null } });
    const response = await GET(new Request("https://ringlink.fr/auth/confirm?token_hash=bad&type=invite"));
    expect(response.headers.get("location")).toContain("/connexion?error=lien");
  });

  it("propose la connexion si le lien d'invitation est déjà consommé", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    getUser.mockResolvedValue({ data: { user: null } });
    const token = "a".repeat(64);
    const response = await GET(
      new Request(`https://ringlink.fr/auth/confirm?token_hash=used&type=invite&next=/invitation/${token}`),
    );
    expect(response.headers.get("location")).toBe(`https://ringlink.fr/invitation/${token}?lien=utilise`);
  });

  it("renvoie vers le mariage si le lien est déjà consommé mais la session existe", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    getUser.mockResolvedValue({ data: { user: { id: "couple-1" } } });
    landingPath.mockResolvedValue("/mariage/w1");
    const response = await GET(
      new Request("https://ringlink.fr/auth/confirm?token_hash=used&type=invite&next=/invitation/" + "a".repeat(64)),
    );
    expect(response.headers.get("location")).toBe("https://ringlink.fr/mariage/w1");
  });
});
