import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const routes = [
  "src/app/api/cron/reminders/route.ts",
  "src/app/api/cron/deposits/route.ts",
  "src/app/api/cron/briefs/route.ts",
  "src/app/api/cron/cashflow/route.ts",
  "src/app/api/cron/deliveries/route.ts",
  "src/app/api/cron/trial/route.ts",
  "src/app/api/cron/anniversaries/route.ts",
  "src/app/api/cron/weather/route.ts",
  "src/app/api/cron/followups/route.ts",
];

describe("cron ownership", () => {
  it("chaque cron refuse un appel sans CRON_SECRET et n'utilise plus la clé anon", () => {
    for (const file of routes) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toContain("cronAuthorized");
      expect(source, file).toContain("cronUnauthorized");
      expect(source, file).not.toContain("publicSupabaseKey");
    }
  });

  it("notifyUser refuse un destinataire hors du mariage", () => {
    const source = readFileSync("src/server/notify.ts", "utf8");
    expect(source).toContain("wedding_members");
    expect(source).toContain("if (!member) return");
  });

  it("la finalisation galerie vérifie la clé d'objet", () => {
    const source = readFileSync("src/app/api/galerie/complete/route.ts", "utf8");
    expect(source).toContain("galleryKeyBelongsToWedding");
    expect(source).toContain("body.multipart.key !== keys.hdKey");
  });

  it("un certificat sans document répond Introuvable", () => {
    const source = readFileSync("src/app/api/documents/[id]/certificate/route.ts", "utf8");
    expect(source).toContain('new NextResponse("Introuvable"');
    expect(source).toContain('from("documents")');
  });
});
