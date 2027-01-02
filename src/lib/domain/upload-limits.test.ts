import { describe, expect, it } from "vitest";
import { FUNCTION_REQUEST_MAX_BYTES, readApiJson, requestBodyTooLarge, tooHeavyMessage } from "./upload-limits";

describe("upload limits", () => {
  it("fixe le plafond des fonctions à 4,5 Mo", () => {
    expect(FUNCTION_REQUEST_MAX_BYTES).toBe(Math.floor(4.5 * 1024 * 1024));
    expect(tooHeavyMessage()).toBe("Fichier trop lourd (max 4,5 Mo)");
    expect(requestBodyTooLarge(FUNCTION_REQUEST_MAX_BYTES)).toBe(false);
    expect(requestBodyTooLarge(FUNCTION_REQUEST_MAX_BYTES + 1)).toBe(true);
  });

  it("lit un 413 ou une réponse non JSON sans lever d'erreur", async () => {
    const tooLarge = await readApiJson(new Response("FUNCTION_PAYLOAD_TOO_LARGE", { status: 413 }));
    expect(tooLarge.error).toBe("Fichier trop lourd (max 4,5 Mo)");
    const html = await readApiJson(new Response("<html>nope</html>", { status: 502 }));
    expect(html.error).toContain("502");
  });
});
