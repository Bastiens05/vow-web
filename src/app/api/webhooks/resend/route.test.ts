import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

const update = vi.fn();
const eqChannel = vi.fn();
const eqProvider = vi.fn();
const from = vi.fn();
const serviceClient = vi.fn();

vi.mock("@/server/service", async () => {
  const actual = await vi.importActual<typeof import("@/server/service")>("@/server/service");
  return {
    ...actual,
    serviceClient: () => serviceClient(),
  };
});

const { POST } = await import("./route");

const secret = `whsec_${Buffer.from("webhook-unit-secret").toString("base64")}`;
const originalEnv = { ...process.env };

function signedRequest(payload: string, withSecret = secret) {
  const id = "msg_webhook";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const raw = withSecret.startsWith("whsec_") ? withSecret.slice("whsec_".length) : withSecret;
  const signature = createHmac("sha256", Buffer.from(raw, "base64"))
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64");
  return new Request("https://ringlink.fr/api/webhooks/resend", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${signature}`,
    },
    body: payload,
  });
}

afterEach(() => {
  process.env = { ...originalEnv };
  vi.clearAllMocks();
});

describe("webhook Resend", () => {
  it("répond 503 et ne fait rien sans RESEND_WEBHOOK_SECRET", async () => {
    delete process.env.RESEND_WEBHOOK_SECRET;
    const response = await POST(
      new Request("https://ringlink.fr/api/webhooks/resend", {
        method: "POST",
        body: '{"type":"email.delivered"}',
      }),
    );
    expect(response.status).toBe(503);
    expect(serviceClient).not.toHaveBeenCalled();
  });

  it("refuse une signature invalide", async () => {
    process.env.RESEND_WEBHOOK_SECRET = secret;
    const response = await POST(
      new Request("https://ringlink.fr/api/webhooks/resend", {
        method: "POST",
        headers: {
          "svix-id": "msg_webhook",
          "svix-timestamp": String(Math.floor(Date.now() / 1000)),
          "svix-signature": "v1,not-valid",
        },
        body: '{"type":"email.bounced","data":{"email_id":"abc"}}',
      }),
    );
    expect(response.status).toBe(400);
    expect(serviceClient).not.toHaveBeenCalled();
  });

  it("met à jour notification_deliveries par provider_message_id", async () => {
    process.env.RESEND_WEBHOOK_SECRET = secret;
    update.mockReturnValue({ eq: eqProvider });
    eqProvider.mockReturnValue({ eq: eqChannel });
    eqChannel.mockResolvedValue({ error: null });
    from.mockReturnValue({ update });
    serviceClient.mockReturnValue({ from });

    const payload = JSON.stringify({
      type: "email.bounced",
      data: { email_id: "56761188-7520-42d8-8898-ff6fc54ce618", to: ["couple@example.com"] },
    });
    const response = await POST(signedRequest(payload));
    expect(response.status).toBe(200);
    expect(from).toHaveBeenCalledWith("notification_deliveries");
    expect(update).toHaveBeenCalledWith({ status: "bounced" });
    expect(eqProvider).toHaveBeenCalledWith("provider_message_id", "56761188-7520-42d8-8898-ff6fc54ce618");
  });
});
