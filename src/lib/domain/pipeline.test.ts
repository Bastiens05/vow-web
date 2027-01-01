import { describe, expect, it } from "vitest";
import { leadPipelineLabel, leadPipelineStatus } from "./pipeline";

describe("suivi des prospects", () => {
  it("passe au premier RDV dès que le mariage est créé, sans marquer gagnée", () => {
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: [] })).toBe("premier_rdv");
    expect(leadPipelineStatus({ status: "gagnee", weddingId: "w1", quoteStatuses: [] })).toBe("premier_rdv");
    expect(leadPipelineLabel("premier_rdv")).toBe("Premier RDV");
  });

  it("garde en discussion tant qu'aucun mariage n'est créé", () => {
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: null, quoteStatuses: [] })).toBe("en_discussion");
    expect(leadPipelineStatus({ status: "nouvelle", weddingId: null, quoteStatuses: [] })).toBe("nouvelle");
  });

  it("passe à devis envoyé puis gagnée selon le devis", () => {
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: ["sent"] })).toBe("devis_envoye");
    expect(leadPipelineStatus({ status: "en_discussion", weddingId: "w1", quoteStatuses: ["accepted"] })).toBe("gagnee");
    expect(leadPipelineLabel("devis_envoye")).toBe("Devis envoyé");
    expect(leadPipelineLabel("nouvelle")).toBe("Nouvelle demande");
  });
});
