import { describe, expect, it } from "vitest";
import { landingDecision } from "./landing-only";

describe("landingDecision", () => {
  it("rewrites the public home and keeps the showcase routes", () => {
    expect(landingDecision("/")).toBe("rewrite");
    expect(landingDecision("/ringlink")).toBe("allow");
    expect(landingDecision("/ringlink/opengraph-image")).toBe("allow");
    expect(landingDecision("/ringlink/twitter-image")).toBe("allow");
    expect(landingDecision("/mentions-legales")).toBe("allow");
    expect(landingDecision("/confidentialite")).toBe("allow");
    expect(landingDecision("/cgu")).toBe("allow");
    expect(landingDecision("/tarifs")).toBe("allow");
    expect(landingDecision("/presentation")).toBe("allow");
    expect(landingDecision("/api/presentation-interest")).toBe("allow");
    expect(landingDecision("/presentation/ringlink-presentation.pdf")).toBe("allow");
    expect(landingDecision("/presentation/fonts/inter-400.woff2")).toBe("allow");
    expect(landingDecision("/presentation/og.png")).toBe("allow");
    expect(landingDecision("/favicon.ico")).toBe("allow");
    expect(landingDecision("/robots.txt")).toBe("allow");
    expect(landingDecision("/sitemap.xml")).toBe("allow");
    expect(landingDecision("/icon-192.png")).toBe("allow");
    expect(landingDecision("/api/cron/reminders")).toBe("allow");
    expect(landingDecision("/api/cron/deposits")).toBe("allow");
    expect(landingDecision("/api/cron/weather")).toBe("allow");
  });

  it("sends the app elsewhere back to the home", () => {
    expect(landingDecision("/espace")).toBe("redirect");
    expect(landingDecision("/connexion")).toBe("redirect");
    expect(landingDecision("/api/stripe/webhook")).toBe("redirect");
  });
});
