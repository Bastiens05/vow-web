export type SignatureProofEvent = {
  at: string;
  actor: string;
  role: "vendor" | "couple";
  name: string;
  ip: string;
  userAgent: string;
  pdfSha256: string;
  withdrawalWaiver: boolean;
};

export type SignatureProofDossier = {
  method: "docuseal" | "integrated";
  contractId: string;
  pdfSha256: string;
  signedPdfPath: string;
  events: SignatureProofEvent[];
  docusealAuditTrail: unknown;
  withdrawalWaiver: boolean;
};

export function proofIsComplete(dossier: SignatureProofDossier): boolean {
  if (!/^[0-9a-f]{64}$/.test(dossier.pdfSha256)) return false;
  if (!dossier.signedPdfPath) return false;
  if (dossier.events.length === 0) return false;
  return dossier.events.every(
    (event) => Boolean(event.at) && Boolean(event.name) && event.pdfSha256 === dossier.pdfSha256,
  );
}

export function waiverRecorded(events: readonly SignatureProofEvent[]): boolean {
  return events.some((event) => event.withdrawalWaiver);
}
