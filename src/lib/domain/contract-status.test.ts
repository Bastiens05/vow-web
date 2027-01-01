import { describe, expect, it } from "vitest";
import { contractStatusLabel } from "./contract-status";

describe("statut du contrat", () => {
  it("affiche Signé lorsque le contrat est signé", () => {
    expect(contractStatusLabel({ signed: 1, pending: 0 })).toBe("Signé");
    expect(contractStatusLabel({ signed: 0, pending: 1 })).toBe("À signer");
    expect(contractStatusLabel({ signed: 0, pending: 0 })).toBe("—");
  });
});
