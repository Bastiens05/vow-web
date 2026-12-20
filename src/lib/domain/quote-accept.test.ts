import { describe, expect, it } from "vitest";
import { coupleCanAcceptQuote, quoteAcceptWroteOne } from "./quote-accept";

describe("couple quote acceptance", () => {
  it("lets the wedding couple accept a sent quote", () => {
    expect(
      coupleCanAcceptQuote({
        isCoupleMember: true,
        quoteWeddingId: "wed-1",
        weddingId: "wed-1",
        status: "sent",
      }),
    ).toEqual({ ok: true });
  });

  it("refuses a vendor, a draft, or a quote from another wedding", () => {
    expect(
      coupleCanAcceptQuote({
        isCoupleMember: false,
        quoteWeddingId: "wed-1",
        weddingId: "wed-1",
        status: "sent",
      }).ok,
    ).toBe(false);
    expect(
      coupleCanAcceptQuote({
        isCoupleMember: true,
        quoteWeddingId: "wed-1",
        weddingId: "wed-1",
        status: "draft",
      }).ok,
    ).toBe(false);
    expect(
      coupleCanAcceptQuote({
        isCoupleMember: true,
        quoteWeddingId: "wed-2",
        weddingId: "wed-1",
        status: "sent",
      }).ok,
    ).toBe(false);
  });

  it("requires exactly one updated row", () => {
    expect(quoteAcceptWroteOne(1)).toBe(true);
    expect(quoteAcceptWroteOne(0)).toBe(false);
    expect(quoteAcceptWroteOne(2)).toBe(false);
  });
});
