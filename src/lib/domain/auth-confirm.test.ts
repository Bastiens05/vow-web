import { describe, expect, it } from "vitest";
import {
  coupleGreetingName,
  greetingLine,
  hashSessionTokens,
  invitationConfirmUrl,
  isAuthOtpType,
} from "./auth-confirm";

describe("lien de confirmation", () => {
  it("construit /auth/confirm avec le hashed_token, sans action_link Supabase", () => {
    expect(
      invitationConfirmUrl({
        site: "https://ringlink.fr",
        tokenHash: "abc123",
        type: "signup",
        next: "/invitation/" + "a".repeat(64),
      }),
    ).toBe(
      `https://ringlink.fr/auth/confirm?token_hash=abc123&type=signup&next=${encodeURIComponent(`/invitation/${"a".repeat(64)}`)}`,
    );
    expect(isAuthOtpType("invite")).toBe(true);
    expect(isAuthOtpType("sms")).toBe(false);
  });

  it("lit access_token et refresh_token dans le fragment", () => {
    expect(hashSessionTokens("#access_token=tok&refresh_token=ref&type=signup")).toEqual({
      accessToken: "tok",
      refreshToken: "ref",
      type: "signup",
    });
    expect(hashSessionTokens("#error=otp_expired")).toBeNull();
  });

  it("salue le couple par les prénoms, sans Bonjour Bonjour", () => {
    expect(coupleGreetingName("Léa", "Tom")).toBe("Léa et Tom");
    expect(coupleGreetingName("Léa", "")).toBe("Léa");
    expect(coupleGreetingName("", "")).toBe("");
    expect(greetingLine("Léa et Tom")).toBe("Bonjour Léa et Tom,");
    expect(greetingLine("Bonjour")).toBe("Bonjour,");
    expect(greetingLine("")).toBe("Bonjour,");
  });
});
