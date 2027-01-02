import { docusealConfigured } from "@/lib/domain/contract-sign";

export type DocusealSubmitter = {
  role: string;
  email: string;
  name: string;
  externalId: string;
};

export type DocusealSubmission = {
  id: string;
  submitters: { id: string; email: string; embedSrc: string; externalId: string }[];
};

function apiRoot(): string {
  return (process.env.DOCUSEAL_URL ?? "").replace(/\/$/, "");
}

async function docusealRequest(path: string, init?: RequestInit): Promise<unknown | null> {
  if (!docusealConfigured()) return null;
  const response = await fetch(`${apiRoot()}${path}`, {
    ...init,
    headers: {
      "X-Auth-Token": process.env.DOCUSEAL_API_KEY ?? "",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) return null;
  return response.json();
}

export async function createDocusealPdfSubmission(input: {
  name: string;
  pdfBase64: string;
  submitters: DocusealSubmitter[];
  completedRedirectUrl: string;
}): Promise<DocusealSubmission | null> {
  const payload = (await docusealRequest("/submissions/pdf", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      send_email: false,
      order: "random",
      completed_redirect_url: input.completedRedirectUrl,
      documents: [{ name: `${input.name}.pdf`, file: input.pdfBase64 }],
      submitters: input.submitters.map((submitter) => ({
        role: submitter.role,
        email: submitter.email,
        name: submitter.name,
        external_id: submitter.externalId,
      })),
    }),
  })) as
    | {
        id?: number | string;
        submitters?: { id?: number | string; email?: string; embed_src?: string; external_id?: string }[];
      }
    | { id?: number | string; submitters?: { id?: number | string; email?: string; embed_src?: string; external_id?: string }[] }[]
    | null;
  const row = Array.isArray(payload) ? payload[0] : payload;
  if (!row?.id) return null;
  return {
    id: String(row.id),
    submitters: (row.submitters ?? []).map((submitter) => ({
      id: String(submitter.id ?? ""),
      email: submitter.email ?? "",
      embedSrc: submitter.embed_src ?? "",
      externalId: submitter.external_id ?? "",
    })),
  };
}

export async function downloadDocusealDocuments(submissionId: string): Promise<{ name: string; url: string }[]> {
  const payload = (await docusealRequest(`/submissions/${encodeURIComponent(submissionId)}/documents`)) as
    | { documents?: { name?: string; url?: string }[] }
    | { name?: string; url?: string }[]
    | null;
  const documents = Array.isArray(payload) ? payload : payload?.documents ?? [];
  return documents
    .filter((document) => document.url)
    .map((document) => ({ name: document.name ?? "contrat-signe.pdf", url: document.url as string }));
}

export async function fetchDocusealSubmission(submissionId: string): Promise<{ status: string } | null> {
  const payload = (await docusealRequest(`/submissions/${encodeURIComponent(submissionId)}`)) as { status?: string } | null;
  if (!payload) return null;
  return { status: payload.status ?? "" };
}
