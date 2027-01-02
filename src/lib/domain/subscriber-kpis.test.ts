import { describe, expect, it } from "vitest";
import { hasActiveSubscriptionForDirectory } from "./beta-testers";
import {
  PAYING_SUBSCRIBER_GOAL,
  countSubscriberKpis,
  isPayingSubscriber,
  payingGoalLabel,
  subscriberKpiBucket,
} from "./subscriber-kpis";

const now = new Date("2027-01-02T12:00:00.000Z");

describe("compteurs d'abonnés réels", () => {
  it("compte uniquement les abonnements payants actifs", () => {
    expect(isPayingSubscriber({ status: "active", comped: false })).toBe(true);
    expect(isPayingSubscriber({ status: "trialing", comped: false })).toBe(false);
    expect(isPayingSubscriber({ status: "tester", betaTester: true, testerUntil: "2027-04-02T12:00:00.000Z" })).toBe(false);
    expect(isPayingSubscriber({ status: "expired", comped: false })).toBe(false);
  });

  it("exclut les accès offerts, y compris Bastien et Arganne", () => {
    expect(
      subscriberKpiBucket({
        status: "active",
        comped: true,
        email: "contact@bastiensellier.com",
        isAdmin: true,
      }),
    ).toBe("offered");
    expect(subscriberKpiBucket({ status: "active", comped: true, email: "arganne@example.com" })).toBe("offered");
    expect(isPayingSubscriber({ status: "active", comped: true })).toBe(false);
  });

  it("exclut les comptes admin_emails et admins même s'ils sont actifs", () => {
    expect(
      isPayingSubscriber({
        status: "active",
        comped: false,
        email: "admin@example.com",
        adminEmails: ["admin@example.com"],
      }),
    ).toBe(false);
    expect(isPayingSubscriber({ status: "active", isAdmin: true })).toBe(false);
    expect(subscriberKpiBucket({ status: "active", isAdmin: true })).toBe("excluded");
  });

  it("affiche les testeurs 90 jours à part et ne les compte qu'après paiement", () => {
    const tester = {
      status: "tester",
      comped: false,
      betaTester: true,
      testerUntil: "2027-04-02T12:00:00.000Z",
      now,
    };
    expect(subscriberKpiBucket(tester)).toBe("tester");
    expect(isPayingSubscriber(tester)).toBe(false);
    expect(subscriberKpiBucket({ ...tester, status: "active", testerUntil: null })).toBe("paying");
  });

  it("sépare payants, accès offerts et testeurs pour l'objectif 300", () => {
    const counts = countSubscriberKpis([
      { status: "active", comped: false },
      { status: "active", comped: false },
      { status: "trialing" },
      { status: "active", comped: true, email: "contact@bastiensellier.com", isAdmin: true },
      { status: "active", comped: true },
      { status: "tester", betaTester: true, testerUntil: "2027-04-02T12:00:00.000Z", now },
      { status: "active", isAdmin: true },
    ]);
    expect(counts).toEqual({ paying: 2, offered: 2, testers: 1, goal: PAYING_SUBSCRIBER_GOAL });
    expect(payingGoalLabel(counts.paying)).toBe("2 / 300");
  });

  it("garde l'annuaire actif pour un accès offert", () => {
    expect(hasActiveSubscriptionForDirectory({ status: "active", comped: true })).toBe(true);
    expect(hasActiveSubscriptionForDirectory({ status: "tester", comped: true })).toBe(true);
  });
});
