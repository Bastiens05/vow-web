import { describe, expect, it } from "vitest";
import { creditNoteLabel, invoiceHasCreditNote } from "./billing-credit";

describe("credit note guard", () => {
  const documents = [
    { kind: "invoice", source_id: null, number_label: "FA-2026-0001" },
    { kind: "credit_note", source_id: "inv-1", number_label: "AV-2026-0001" },
  ];

  it("detects an existing credit note for the issued invoice", () => {
    expect(invoiceHasCreditNote(documents, "inv-1")).toBe(true);
    expect(invoiceHasCreditNote(documents, "inv-2")).toBe(false);
    expect(creditNoteLabel(documents, "inv-1")).toBe("AV-2026-0001");
  });
});
