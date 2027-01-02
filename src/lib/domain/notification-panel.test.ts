import { describe, expect, it } from "vitest";
import {
  coupleHomePath,
  notificationForUser,
  notificationTarget,
  vendorHidesFloatingChrome,
} from "./notification-panel";

describe("notification panel", () => {
  it("sends each notice to its wedding screen", () => {
    expect(notificationTarget("message", "w1", "u2")).toBe("/mariage/w1/messages?avec=u2");
    expect(notificationTarget("reminder", "w1", null)).toBe("/mariage/w1");
    expect(notificationTarget("shift", "w1", null)).toBe("/mariage/w1/jour");
    expect(notificationTarget("alert", null, null)).toBe("/nouveautes");
  });

  it("keeps notes meant for the signed-in person", () => {
    expect(notificationForUser({ recipient_user_id: "me", author_id: "other", kind: "alert" }, "me")).toBe(true);
    expect(notificationForUser({ recipient_user_id: null, author_id: "other", kind: "shift" }, "me")).toBe(true);
    expect(notificationForUser({ recipient_user_id: null, author_id: "me", kind: "shift" }, "me")).toBe(false);
    expect(notificationForUser({ recipient_user_id: null, author_id: "other", kind: "message" }, "me")).toBe(false);
  });

  it("hides the floating vendor chrome on desk routes", () => {
    expect(vendorHidesFloatingChrome("/espace")).toBe(true);
    expect(vendorHidesFloatingChrome("/espace/rendez-vous")).toBe(true);
    expect(vendorHidesFloatingChrome("/mariage/abc")).toBe(true);
    expect(vendorHidesFloatingChrome("/mariages")).toBe(false);
    expect(coupleHomePath("/espace")).toBe(true);
    expect(coupleHomePath("/mariage/abc")).toBe(true);
    expect(coupleHomePath("/mariage/abc/messages")).toBe(false);
  });
});
