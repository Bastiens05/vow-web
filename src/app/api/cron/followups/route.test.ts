import { afterEach, describe, expect, it } from "vitest";
import { GET, POST } from "./route";

const original = process.env.CRON_SECRET;

afterEach(() => {
  if (original === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = original;
});

describe("cron followups", () => {
  it("répond 401 sans le bon secret", async () => {
    process.env.CRON_SECRET = "cron-test-secret";
    const denied = await GET(new Request("https://ringlink.fr/api/cron/followups"));
    expect(denied.status).toBe(401);
    const wrong = await GET(
      new Request("https://ringlink.fr/api/cron/followups", {
        headers: { authorization: "Bearer autre-secret" },
      }),
    );
    expect(wrong.status).toBe(401);
  });

  it("répond 401 à un POST sans secret", async () => {
    process.env.CRON_SECRET = "cron-test-secret";
    const denied = await POST(new Request("https://ringlink.fr/api/cron/followups", { method: "POST" }));
    expect(denied.status).toBe(401);
  });
});
