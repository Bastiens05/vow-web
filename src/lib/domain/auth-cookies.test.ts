import { describe, expect, it } from "vitest";
import { isAuthCookieName } from "./auth-cookies";

describe("isAuthCookieName", () => {
  it("recognizes Supabase session cookies and leaves the theme cookie alone", () => {
    expect(isAuthCookieName("sb-hwrcmkvfuytviixqibzo-auth-token")).toBe(true);
    expect(isAuthCookieName("sb-hwrcmkvfuytviixqibzo-auth-token.0")).toBe(true);
    expect(isAuthCookieName("ringlink_theme")).toBe(false);
    expect(isAuthCookieName("vow-guide")).toBe(false);
  });
});
