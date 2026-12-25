import { describe, expect, it } from "vitest";
import { bubbleStatusLabel, tradeBalance, unpaidDocumentCents } from "./bubble";

describe("bulle documents", () => {
  it("additionne les documents pas encore payés", () => {
    expect(unpaidDocumentCents([
      { status: "to_sign", amountCents: 120_000 },
      { status: "signed", amountCents: 30_000 },
      { status: "paid", amountCents: 50_000 },
      { status: "to_sign", amountCents: null },
    ])).toBe(150_000);
    expect(bubbleStatusLabel("paid")).toBe("Payé");
  });

  it("garde le reste du budget à côté des documents", () => {
    expect(tradeBalance({ documentCents: 150_000, budgetRemainingCents: 840_000 })).toEqual({
      documentCents: 150_000,
      budgetRemainingCents: 840_000,
    });
  });
});
