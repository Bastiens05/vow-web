import { describe, expect, it } from "vitest";
import { publicLinkOrigin, publicMetadataBase, publicOgImage, ringlinkShareImages, ringlinkSiteOrigin } from "./ringlink-origin";

describe("ringlinkSiteOrigin", () => {
  it("prend l'URL du déploiement en preview, même si le site de production est défini", () => {
    expect(
      ringlinkSiteOrigin({
        VERCEL_ENV: "preview",
        VERCEL_URL: "vow-preview.vercel.app",
        VERCEL_BRANCH_URL: "vow-web-git-branch.vercel.app",
        NEXT_PUBLIC_SITE_URL: "https://vow-web.vercel.app",
      }),
    ).toBe("https://vow-web-git-branch.vercel.app");
  });

  it("retombe sur l'alias de branche en preview si VERCEL_URL manque", () => {
    expect(
      ringlinkSiteOrigin({
        VERCEL_ENV: "preview",
        VERCEL_BRANCH_URL: "vow-web-git-branch.vercel.app/",
        NEXT_PUBLIC_SITE_URL: "https://ringlink.fr",
      }),
    ).toBe("https://vow-web-git-branch.vercel.app");
  });

  it("utilise le site configuré hors preview", () => {
    expect(
      ringlinkSiteOrigin({
        VERCEL_ENV: "production",
        VERCEL_URL: "vow-web.vercel.app",
        NEXT_PUBLIC_SITE_URL: "https://ringlink.fr/",
      }),
    ).toBe("https://ringlink.fr");
  });

  it("pointe les images de partage vers le site public, pas vers l'hôte de preview", () => {
    const images = ringlinkShareImages({
      VERCEL_ENV: "preview",
      VERCEL_URL: "vow-preview.vercel.app",
      NEXT_PUBLIC_SITE_URL: "https://vow-web.vercel.app",
    });
    expect(images.openGraph).toBe("https://vow-web.vercel.app/ringlink/opengraph-image");
    expect(images.twitter).toBe("https://vow-web.vercel.app/ringlink/twitter-image");
  });

  it("résout l'og:image publique sans jamais utiliser VERCEL_URL", () => {
    const preview = {
      VERCEL_ENV: "preview",
      VERCEL_URL: "vow-llnvkoagg-selliers-projects.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "vow-web.vercel.app",
      NEXT_PUBLIC_SITE_URL: "https://vow-web.vercel.app",
    };
    expect(publicMetadataBase(preview)).toBe("https://vow-web.vercel.app");
    expect(publicOgImage(preview)).toBe("https://vow-web.vercel.app/og.png");
    expect(publicOgImage(preview)).not.toContain("selliers-projects");
    expect(
      publicMetadataBase({
        VERCEL_ENV: "preview",
        VERCEL_URL: "vow-preview.vercel.app",
        VERCEL_PROJECT_PRODUCTION_URL: "vow-web.vercel.app/",
      }),
    ).toBe("https://vow-web.vercel.app");
    expect(publicMetadataBase({ VERCEL_URL: "vow-preview.vercel.app" })).toBeUndefined();
  });

  it("utilise VERCEL_URL quand aucun site n'est configuré", () => {
    expect(ringlinkSiteOrigin({ VERCEL_URL: "vow-abc.vercel.app" })).toBe("https://vow-abc.vercel.app");
    expect(ringlinkSiteOrigin({})).toBeUndefined();
  });

  it("ignore une URL locale dès qu'un hôte public est connu", () => {
    expect(
      ringlinkSiteOrigin({
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
        host: "vow-web.vercel.app",
        proto: "https",
      }),
    ).toBe("https://vow-web.vercel.app");
    expect(
      ringlinkSiteOrigin({
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        VERCEL_BRANCH_URL: "vow-web-git-branch.vercel.app",
      }),
    ).toBe("https://vow-web-git-branch.vercel.app");
    expect(ringlinkSiteOrigin({ NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000" })).toBeUndefined();
  });
});

describe("publicLinkOrigin", () => {
  it("prend le site public et ignore l'hôte de preview", () => {
    expect(
      publicLinkOrigin({
        VERCEL_ENV: "preview",
        VERCEL_URL: "vow-preview.vercel.app",
        VERCEL_BRANCH_URL: "vow-web-git-branch.vercel.app",
        VERCEL_PROJECT_PRODUCTION_URL: "vow-web.vercel.app",
        NEXT_PUBLIC_SITE_URL: "https://ringlink.fr/",
        host: "vow-llnvkoagg-selliers-projects.vercel.app",
      }),
    ).toBe("https://ringlink.fr");
  });

  it("retombe sur ringlink.fr sans jamais construire l'URL depuis VERCEL_URL", () => {
    const origin = publicLinkOrigin({
      VERCEL_ENV: "preview",
      VERCEL_URL: "vow-abc.vercel.app",
      NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
    });
    expect(origin).toBe("https://ringlink.fr");
    expect(origin).not.toContain("vercel.app");
  });
});
