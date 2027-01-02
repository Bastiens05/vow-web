import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyResendSignature } from "./resend-signature";

function sign(payload: string, secret: string, id: string, timestamp: string): string {
  const raw = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  const key = Buffer.from(raw, "base64");
  return createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest("base64");
}

describe("signature Svix Resend", () => {
  const secret = `whsec_${Buffer.from("unit-test-secret-key").toString("base64")}`;
  const payload = '{"type":"email.delivered"}';
  const id = "msg_unit";
  const timestamp = "1700000000";

  it("accepte une signature valide dans la fenêtre", () => {
    const signature = `v1,${sign(payload, secret, id, timestamp)}`;
    expect(
      verifyResendSignature(payload, { id, timestamp, signature }, secret, 1700000000 * 1000),
    ).toBe(true);
  });

  it("refuse une signature périmée, un autre secret ou des en-têtes absents", () => {
    const signature = `v1,${sign(payload, secret, id, timestamp)}`;
    expect(
      verifyResendSignature(payload, { id, timestamp, signature }, secret, 1700000500 * 1000),
    ).toBe(false);
    expect(
      verifyResendSignature(payload, { id, timestamp, signature }, `whsec_${Buffer.from("other").toString("base64")}`, 1700000000 * 1000),
    ).toBe(false);
    expect(verifyResendSignature(payload, { id: null, timestamp, signature }, secret)).toBe(false);
  });
});
