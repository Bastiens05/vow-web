import { describe, expect, it } from "vitest";
import { parseRinglinkTheme, themeToggleLabel } from "./theme";

describe("ringlink theme", () => {
  it("defaults to dark and only accepts light as the other value", () => {
    expect(parseRinglinkTheme(undefined)).toBe("dark");
    expect(parseRinglinkTheme("")).toBe("dark");
    expect(parseRinglinkTheme("dark")).toBe("dark");
    expect(parseRinglinkTheme("light")).toBe("light");
    expect(parseRinglinkTheme("blue")).toBe("dark");
  });

  it("names the switch in French", () => {
    expect(themeToggleLabel("dark")).toBe("Passer en mode clair");
    expect(themeToggleLabel("light")).toBe("Passer en mode sombre");
  });
});
