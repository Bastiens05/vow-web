import { describe, expect, it } from "vitest";
import {
  TESTER_FOUNDERS_RESERVED,
  TESTER_PLACE_LIMIT,
  betaInviteDisplayStatus,
  canCreateTesterInvite,
  testerAccessPhase,
  testerPlacesLabel,
  testerPlacesTaken,
  testerReminderDue,
  canCreateLifetimeInvite,
  lifetimeInviteUsed,
  lifetimePlacesLabel,
  addonBillingAllowed,
  hasActiveSubscriptionForDirectory,
  directorySubscriptionLabel,
  directoryRankBoost,
  occupiesFoundersPlace,
  testerPlacesRemaining,
  testerApplicationsClosed,
  applicationPurgeDue,
  TESTER_APPLICATION_NOTICE,
} from "./beta-testers";
import { subscriberKpiBucket } from "./subscriber-kpis";

const now = new Date("2027-01-02T12:00:00.000Z");

describe("programme testeurs", () => {
  it("compte les places occupées et libère une invitation révoquée non utilisée", () => {
    const invites = [
      { status: "created" as const, expires_at: "2027-02-01T12:00:00.000Z" },
      { status: "used" as const, expires_at: "2027-02-01T12:00:00.000Z", used_at: "2027-01-03T12:00:00.000Z" },
      { status: "revoked" as const, expires_at: "2027-02-01T12:00:00.000Z", revoked_at: "2027-01-04T12:00:00.000Z" },
      { status: "created" as const, expires_at: "2027-01-01T12:00:00.000Z" },
    ];
    expect(testerPlacesTaken(invites, now)).toBe(2);
    expect(testerPlacesLabel(2)).toBe("2 / 20 places");
    expect(canCreateTesterInvite(19)).toBe(true);
    expect(canCreateTesterInvite(20)).toBe(false);
    expect(TESTER_PLACE_LIMIT).toBe(20);
  });

  it("n'impute pas un Studio offert à vie aux 20 places ni aux places fondateurs", () => {
    const lifetime = {
      status: "used" as const,
      expires_at: "2027-02-01T12:00:00.000Z",
      used_at: "2027-01-03T12:00:00.000Z",
      lifetime_studio: true,
    };
    expect(testerPlacesTaken([lifetime], now)).toBe(0);
    expect(occupiesFoundersPlace(lifetime, now)).toBe(false);
    expect(canCreateTesterInvite(20, true)).toBe(true);
    expect(
      subscriberKpiBucket({
        status: "active",
        comped: true,
        email: "arganne.photos@gmail.com",
      }),
    ).toBe("offered");
  });

  it("limite Studio offert à vie à un seul usage et laisse les add-ons facturables", () => {
    const used = {
      status: "used" as const,
      expires_at: "2027-02-01T12:00:00.000Z",
      used_at: "2027-01-03T12:00:00.000Z",
      lifetime_studio: true,
    };
    expect(lifetimeInviteUsed([used])).toBe(true);
    expect(lifetimePlacesLabel(true)).toBe("1 / 1");
    expect(canCreateLifetimeInvite([used], now)).toBe(false);
    expect(canCreateLifetimeInvite([], now)).toBe(true);
    expect(addonBillingAllowed(true)).toBe(true);
  });

  it("traite un compte offert comme un abonnement actif pour l'annuaire, sans avantage de rang", () => {
    expect(hasActiveSubscriptionForDirectory({ status: "active", comped: false })).toBe(true);
    expect(hasActiveSubscriptionForDirectory({ status: "tester", comped: true })).toBe(true);
    expect(hasActiveSubscriptionForDirectory({ status: "trialing", comped: false })).toBe(false);
    expect(directorySubscriptionLabel({ status: "active", comped: true })).toBe("Accès offert");
    expect(directoryRankBoost({ status: "active", comped: true })).toBe(0);
    expect(directoryRankBoost({ status: "active", comped: false })).toBe(0);
  });

  it("affiche créée, utilisée, expirée", () => {
    expect(betaInviteDisplayStatus({ status: "created", expires_at: "2027-02-01T00:00:00.000Z" }, now)).toBe("creee");
    expect(betaInviteDisplayStatus({ status: "used", expires_at: "2027-02-01T00:00:00.000Z" }, now)).toBe("utilisee");
    expect(betaInviteDisplayStatus({ status: "created", expires_at: "2026-12-01T00:00:00.000Z" }, now)).toBe("expiree");
  });

  it("passe le testeur en lecture seule après 90 jours, puis expire", () => {
    expect(testerAccessPhase({ testerUntil: "2027-04-02T12:00:00.000Z", now })).toBe("active");
    expect(testerAccessPhase({ testerUntil: "2026-12-20T12:00:00.000Z", now })).toBe("readonly");
    expect(testerAccessPhase({ testerUntil: "2026-11-01T12:00:00.000Z", now })).toBe("expired");
    expect(testerReminderDue("2027-01-12T12:00:00.000Z", now)).toBe(true);
    expect(testerReminderDue("2027-03-01T12:00:00.000Z", now)).toBe(false);
  });

  it("n'attribue une place fondateur qu'au paiement, dans la limite de 20", () => {
    expect(TESTER_FOUNDERS_RESERVED).toBe(false);
  });

  it("ferme les candidatures à 0 place et purge les non retenues 6 mois après la fin", () => {
    expect(testerPlacesRemaining(18)).toBe(2);
    expect(testerApplicationsClosed(20)).toBe(true);
    expect(applicationPurgeDue({ status: "refusee", programEndsAt: "2027-06-30", now: new Date("2027-12-30T00:00:00.000Z") })).toBe(true);
    expect(applicationPurgeDue({ status: "nouvelle", programEndsAt: "2027-06-30", now: new Date("2027-12-29T00:00:00.000Z") })).toBe(false);
    expect(applicationPurgeDue({ status: "invitee", programEndsAt: "2027-06-30", now: new Date("2028-01-01T00:00:00.000Z") })).toBe(false);
    expect(TESTER_APPLICATION_NOTICE).toContain("contact");
  });
});
