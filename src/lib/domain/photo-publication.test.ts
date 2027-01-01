import { describe, expect, it } from "vitest";
import { weddingAllowsUsage, type PhotoChoice } from "./photo-publication";

const lea: PhotoChoice = {
  authorId: "lea",
  usageSite: true,
  usageSocial: true,
  usageAds: false,
  none: false,
  withdrawnAt: null,
};
const hugo: PhotoChoice = { ...lea, authorId: "hugo", usageSocial: false };

describe("autorisation de publication", () => {
  it("n'autorise rien tant que les deux n'ont pas répondu", () => {
    expect(weddingAllowsUsage([lea], ["lea", "hugo"], "site")).toBe(false);
  });

  it("n'autorise que les usages acceptés par les deux", () => {
    expect(weddingAllowsUsage([hugo, lea], ["lea", "hugo"], "site")).toBe(true);
    expect(weddingAllowsUsage([hugo, lea], ["lea", "hugo"], "social")).toBe(false);
  });

  it("bloque après un retrait", () => {
    expect(weddingAllowsUsage([{ ...lea, withdrawnAt: "2027-01-02" }, hugo], ["lea", "hugo"], "site")).toBe(false);
  });
});
