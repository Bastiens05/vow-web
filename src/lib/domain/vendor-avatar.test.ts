import { describe, expect, it } from "vitest";
import { vendorAvatarName, vendorInitials, vendorLogoUrl, vendorShowsLogo } from "./vendor-avatar";

describe("vendor avatar", () => {
  it("builds initials from the business name", () => {
    expect(vendorAvatarName("Camille Atelier", "Camille Test")).toBe("Camille Atelier");
    expect(vendorInitials(vendorAvatarName("Camille Atelier", "Camille Test"))).toBe("CA");
    expect(vendorInitials("Thomas Martin")).toBe("TM");
    expect(vendorInitials("Camille")).toBe("CA");
    expect(vendorInitials("")).toBe("R");
  });

  it("falls back to the person name when the business name is empty", () => {
    expect(vendorAvatarName("  ", "Camille Test")).toBe("Camille Test");
    expect(vendorInitials(vendorAvatarName(null, "Camille Test"))).toBe("CT");
  });

  it("uses the profile logo path when one exists", () => {
    expect(vendorShowsLogo("user/logo.png")).toBe(true);
    expect(vendorShowsLogo(null)).toBe(false);
    expect(vendorShowsLogo("")).toBe(false);
    expect(vendorLogoUrl(null)).toBeNull();
  });
});
