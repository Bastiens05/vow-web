import { afterEach, describe, expect, it } from "vitest";
import { cronAuthorized } from "./cron-auth";

const original = process.env.CRON_SECRET;

afterEach(() => {
  if (original === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = original;
});

describe("cronAuthorized", () => {
  it("refuse tout appel si CRON_SECRET est absent", () => {
    delete process.env.CRON_SECRET;
    const request = new Request("https://ringlink.fr/api/cron/reminders", {
      headers: { authorization: "Bearer anything" },
    });
    expect(cronAuthorized(request)).toBe(false);
  });

  it("refuse un secret incorrect", () => {
    process.env.CRON_SECRET = "cron-test-secret";
    const request = new Request("https://ringlink.fr/api/cron/reminders", {
      headers: { authorization: "Bearer wrong" },
    });
    expect(cronAuthorized(request)).toBe(false);
  });

  it("accepte le Bearer attendu", () => {
    process.env.CRON_SECRET = "cron-test-secret";
    const request = new Request("https://ringlink.fr/api/cron/reminders", {
      headers: { authorization: "Bearer cron-test-secret" },
    });
    expect(cronAuthorized(request)).toBe(true);
  });
});
