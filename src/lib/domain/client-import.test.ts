import { describe, expect, it } from "vitest";
import {
  duplicateKey,
  guessColumnMapping,
  importReportSummary,
  mapImportRows,
  parseCsv,
  parseQuoteStatus,
  previewImport,
} from "./client-import";

const CSV = `Prénom 1;Nom 1;Prénom 2;Nom 2;E-mail;Date du mariage;Lieu;Montant;Statut
Léa;Martin;Hugo;Bernard;lea@exemple.fr;12/06/2027;Château de Vayres;2400,00;Accepté
Léa;Martin;Hugo;Bernard;lea@exemple.fr;12/06/2027;Château de Vayres;2400,00;Accepté
Camille;Durand;Noé;Petit;camille@exemple.fr;03/09/2027;Bordeaux;1800;Brouillon
`;

describe("import clients", () => {
  it("lit un CSV point-virgule et propose le mapping", () => {
    const parsed = parseCsv(CSV);
    expect(parsed.separator).toBe(";");
    expect(parsed.rows).toHaveLength(3);
    const mapping = guessColumnMapping(parsed.headers);
    expect(mapping.partner_one).toBe(0);
    expect(mapping.couple_email).toBe(4);
    expect(mapping.wedding_date).toBe(5);
    expect(mapping.quote_amount).toBe(7);
  });

  it("rattache un doublon e-mail + date, sans créer un second mariage", () => {
    const parsed = parseCsv(CSV);
    const rows = mapImportRows(parsed, guessColumnMapping(parsed.headers));
    const preview = previewImport(rows, [{ id: "w1", email: "lea@exemple.fr", weddingDate: "2027-06-12" }]);
    expect(preview[0]?.action).toBe("attach");
    expect(preview[0]?.weddingId).toBe("w1");
    expect(preview[1]?.action).toBe("attach");
    expect(preview[2]?.action).toBe("create");
    expect(duplicateKey("LEA@exemple.fr", "2027-06-12")).toBe("lea@exemple.fr::2027-06-12");
    expect(importReportSummary(preview)).toEqual({ created: 1, attached: 2, skipped: 0, quotes: 3, quotesSkipped: 0 });
    expect(importReportSummary(preview, { created: 0, skipped: 1 })).toEqual({
      created: 1,
      attached: 2,
      skipped: 0,
      quotes: 0,
      quotesSkipped: 1,
    });
  });

  it("associe Nom et Prénom sans confondre les colonnes", () => {
    const mapping = guessColumnMapping(["Nom", "Prénom", "Nom", "Prénom", "E-mail", "Date du mariage"]);
    expect(mapping.partner_one_last).toBe(0);
    expect(mapping.partner_one).toBe(1);
    expect(mapping.partner_two_last).toBe(2);
    expect(mapping.partner_two).toBe(3);
  });

  it("décode un CSV Windows-1252", async () => {
    const { decodeCsvBytes } = await import("./client-import");
    const bytes = Uint8Array.from([0x4c, 0xe9, 0x61]); // Léa en Windows-1252
    expect(decodeCsvBytes(bytes)).toBe("Léa");
  });

  it("reconnaît les statuts de devis en français", () => {
    expect(parseQuoteStatus("Accepté")).toBe("accepted");
    expect(parseQuoteStatus("brouillon")).toBe("draft");
    expect(parseQuoteStatus("facturé")).toBe("invoiced");
  });
});
