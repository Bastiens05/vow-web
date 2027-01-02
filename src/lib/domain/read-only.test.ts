import { describe, expect, it } from "vitest";
import { readOnlyWriteAllowed, vendorCanWrite } from "./read-only";

describe("lecture seule après essai", () => {
  it("autorise l'écriture pendant l'essai, l'abonnement et pour le couple", () => {
    expect(vendorCanWrite("trial")).toBe(true);
    expect(vendorCanWrite("active")).toBe(true);
    expect(vendorCanWrite("tester")).toBe(true);
    expect(vendorCanWrite("admin")).toBe(true);
    expect(vendorCanWrite("couple")).toBe(true);
  });

  it("bloque l'écriture prestataire en lecture seule", () => {
    expect(vendorCanWrite("readonly")).toBe(false);
    expect(vendorCanWrite("expired")).toBe(false);
  });

  it("laisse ouverts le compte, l'export et l'abonnement", () => {
    expect(readOnlyWriteAllowed("/abonnement")).toBe(true);
    expect(readOnlyWriteAllowed("/reglages", "v=abonnement")).toBe(true);
    expect(readOnlyWriteAllowed("/reglages", "v=donnees")).toBe(true);
    expect(readOnlyWriteAllowed("/reglages", "v=securite")).toBe(true);
    expect(readOnlyWriteAllowed("/api/compte/export")).toBe(true);
    expect(readOnlyWriteAllowed("/api/compte/suppression")).toBe(true);
    expect(readOnlyWriteAllowed("/nouveautes")).toBe(true);
  });

  it("bloque les écritures métier et les réglages hors compte", () => {
    expect(readOnlyWriteAllowed("/dossiers")).toBe(false);
    expect(readOnlyWriteAllowed("/espace/mariages/nouveau")).toBe(false);
    expect(readOnlyWriteAllowed("/reglages", "v=documents")).toBe(false);
    expect(readOnlyWriteAllowed("/reglages", "v=agent")).toBe(false);
    expect(readOnlyWriteAllowed("/api/galerie/presign")).toBe(false);
    expect(readOnlyWriteAllowed("/mariage/abc/galerie")).toBe(false);
  });
});
