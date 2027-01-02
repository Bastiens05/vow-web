import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmailResult, sendProductEmail } from "./mail";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("envoi Resend", () => {
  it("n'envoie aucun e-mail en preview", async () => {
    process.env.VERCEL_ENV = "preview";
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "RINGLINK <bonjour@ringlink.fr>";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      sendEmailResult({
        to: "couple@example.com",
        subject: "Devis",
        heading: "Votre devis",
        body: "Détail",
        buttonLabel: "Voir",
        buttonUrl: "/devis",
      }),
    ).resolves.toEqual({ ok: false, id: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepte EMAIL_FROM avec nom d'affichage et n'appelle pas le réseau sans clé", async () => {
    process.env.RESEND_API_KEY = "";
    process.env.EMAIL_FROM = "RINGLINK <bonjour@ringlink.fr>";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      sendEmailResult({
        to: "couple@example.com",
        subject: "Devis",
        heading: "Votre devis",
        body: "Détail",
        buttonLabel: "Voir",
        buttonUrl: "/devis",
      }),
    ).resolves.toEqual({ ok: false, id: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("journalise le statut et le nom d'erreur, sans secret ni adresse complète", async () => {
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "RINGLINK <bonjour@ringlink.fr>";
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({ name: "validation_error", message: "Invalid to: couple@example.com" }),
      }),
    );
    await expect(
      sendEmailResult({
        to: "couple@example.com",
        subject: "Devis",
        heading: "Votre devis",
        body: "Détail",
        buttonLabel: "Voir",
        buttonUrl: "https://ringlink.fr/devis",
      }),
    ).resolves.toEqual({ ok: false, id: null });
    expect(error).toHaveBeenCalledWith("[mail] Resend a refusé l'envoi", { status: 422, name: "validation_error" });
    const logged = JSON.stringify(error.mock.calls);
    expect(logged).not.toContain("re_test_secret");
    expect(logged).not.toContain("couple@example.com");
  });

  it("envoie le from formaté RINGLINK <...> sans journaliser le destinataire en cas de succès", async () => {
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "RINGLINK <bonjour@ringlink.fr>";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_123" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      sendEmailResult({
        to: "couple@example.com",
        subject: "Devis",
        heading: "Votre devis",
        body: "Détail",
        buttonLabel: "Voir",
        buttonUrl: "https://ringlink.fr/devis",
      }),
    ).resolves.toEqual({ ok: true, id: "msg_123" });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.from).toBe("Ringlink <bonjour@ringlink.fr>");
  });

  it("journalise aussi un refus sur le courrier produit", async () => {
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "RINGLINK <bonjour@ringlink.fr>";
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ name: "invalid_api_key" }),
      }),
    );
    await expect(sendProductEmail({ to: "couple@example.com", subject: "Alerte", text: "Pluie" })).resolves.toBe(false);
    expect(error).toHaveBeenCalledWith("[mail] Resend a refusé l'envoi", { status: 401, name: "invalid_api_key" });
  });
});
