import { describe, expect, it } from "vitest";
import { vendorInitials, vendorShowsLogo } from "./vendor-avatar";

describe("vendor avatar", () => {
  it("builds initials from the saved name", () => {
    expect(vendorInitials("Thomas Martin")).toBe("TM");
    expect(vendorInitials("Camille")).toBe("CA");
    expect(vendorInitials("")).toBe("R");
  });

  it("uses the profile logo path when one exists", () => {
    expect(vendorShowsLogo("user/logo.png")).toBe(true);
    expect(vendorShowsLogo(null)).toBe(false);
    expect(vendorShowsLogo("")).toBe(false);
  });
});
