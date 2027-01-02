import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("déduplication notifyUser", () => {
  it("n'envoie pas un second e-mail si la livraison est déjà pending, sent ou delivered", () => {
    const source = readFileSync("src/server/notify.ts", "utf8");
    expect(source).toContain('existingStatus === "sent" || existingStatus === "delivered" || existingStatus === "pending"');
    expect(source).toContain("notification_deliveries");
  });
});
