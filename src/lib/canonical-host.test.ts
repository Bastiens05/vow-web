import { describe, expect, it } from "vitest";
import { canonicalHostRedirect } from "./canonical-host";

describe("canonical host redirect", () => {
  it("sends the production vercel host to ringlink.fr with path and query", () => {
    expect(
      canonicalHostRedirect({
        host: "vow-web.vercel.app",
        pathname: "/galerie/abc",
        search: "?section=Portrait",
        vercelEnv: "production",
      }),
    ).toBe("https://ringlink.fr/galerie/abc?section=Portrait");
  });

  it("leaves preview hosts, the canonical host, and non-production requests unchanged", () => {
    expect(
      canonicalHostRedirect({
        host: "vow-web-git-cursor-lot6-galerie-client-dc20-selliers-projects.vercel.app",
        pathname: "/",
        search: "",
        vercelEnv: "preview",
      }),
    ).toBeNull();
    expect(
      canonicalHostRedirect({
        host: "vow-g2qx0q1wn-selliers-projects.vercel.app",
        pathname: "/cgv",
        search: "",
        vercelEnv: "production",
      }),
    ).toBeNull();
    expect(
      canonicalHostRedirect({
        host: "ringlink.fr",
        pathname: "/",
        search: "",
        vercelEnv: "production",
      }),
    ).toBeNull();
    expect(
      canonicalHostRedirect({
        host: "vow-web.vercel.app",
        pathname: "/",
        search: "",
        vercelEnv: "preview",
      }),
    ).toBeNull();
  });
});
