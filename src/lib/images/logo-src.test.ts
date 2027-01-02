import { describe, expect, it } from "vitest";
import { logoSrcWithVersion } from "./logo-src";

describe("logoSrcWithVersion", () => {
  it("ajoute un paramètre de version pour forcer le rechargement", () => {
    expect(logoSrcWithVersion("https://cdn.example/logo.webp", "abc")).toBe("https://cdn.example/logo.webp?v=abc");
    expect(logoSrcWithVersion("https://cdn.example/logo.webp?x=1", 12)).toBe("https://cdn.example/logo.webp?x=1&v=12");
    expect(logoSrcWithVersion(null, "abc")).toBeNull();
  });
});
