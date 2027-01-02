import { describe, expect, it } from "vitest";
import { proofIsComplete, waiverRecorded, type SignatureProofDossier } from "./signature-proof";

const hash = "a".repeat(64);

function dossier(overrides: Partial<SignatureProofDossier> = {}): SignatureProofDossier {
  return {
    method: "integrated",
    contractId: "c1",
    pdfSha256: hash,
    signedPdfPath: "w1/contrat-signe.pdf",
    withdrawalWaiver: false,
    docusealAuditTrail: null,
    events: [
      {
        at: "2027-01-02T12:00:00.000Z",
        actor: "u1",
        role: "couple",
        name: "Inès Martin",
        ip: "203.0.113.10",
        userAgent: "Test",
        pdfSha256: hash,
        withdrawalWaiver: false,
      },
    ],
    ...overrides,
  };
}

describe("dossier de preuve", () => {
  it("exige horodatage, nom, hash et PDF archivé", () => {
    expect(proofIsComplete(dossier())).toBe(true);
    expect(proofIsComplete(dossier({ signedPdfPath: "" }))).toBe(false);
    expect(proofIsComplete(dossier({ pdfSha256: "court" }))).toBe(false);
  });

  it("trace la renonciation seulement si la case a été cochée", () => {
    expect(waiverRecorded(dossier().events)).toBe(false);
    expect(
      waiverRecorded([
        {
          ...dossier().events[0]!,
          withdrawalWaiver: true,
        },
      ]),
    ).toBe(true);
  });
});
