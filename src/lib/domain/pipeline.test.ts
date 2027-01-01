import { describe, expect, it } from "vitest";
import { leadPipelineLabel, leadPipelineStatus } from "./pipeline";

describe("suivi des prospects", () => {
  it("ne marque pas gagnée à la seule conversion en mariage", () => {
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: [] })).toBe("en_discussion");
    expect(leadPipelineStatus({ status: "gagnee", weddingId: "w1", quoteStatuses: [] })).toBe("en_discussion");
  });

  it("passe à devis envoyé puis gagnée selon le devis", () => {
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: ["sent"] })).toBe("devis_envoye");
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: ["accepted"] })).toBe("gagnee");
    expect(leadPipelineLabel("devis_envoye")).toBe("Devis envoyé");
    expect(leadPipelineLabel("nouvelle")).toBe("Nouvelle demande");
  });
});
