import { afterEach, describe, expect, it, vi } from "vitest";
import { logMissingServiceRoleOnce, resetMissingServiceRoleLogForTests } from "./service";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  resetMissingServiceRoleLogForTests();
  vi.restoreAllMocks();
});

describe("clé service manquante", () => {
  it("journalise une seule fois, sans écrire de secret", () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    logMissingServiceRoleOnce("notify");
    logMissingServiceRoleOnce("deliverOutbox");
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]?.[0]).toContain("SUPABASE_SERVICE_ROLE_KEY est absente");
    expect(JSON.stringify(error.mock.calls)).not.toMatch(/eyJ/);
  });

  it("reste silencieux quand la clé est présente", () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    logMissingServiceRoleOnce("notify");
    expect(error).not.toHaveBeenCalled();
  });
});
