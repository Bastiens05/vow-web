import { describe, expect, it } from "vitest";
import {
  balanceFollowupDue,
  defaultFollowupSettings,
  depositFollowupDue,
  followupCanSend,
  followupEventKey,
  followupPreview,
  galleryExpiryFollowupDue,
  questionnaireFollowupDue,
} from "./followups";

describe("relances automatiques", () => {
  it("reste éteint tant que le prestataire n'a pas validé", () => {
    const settings = defaultFollowupSettings();
    expect(settings.every((item) => item.enabled === false)).toBe(true);
    expect(followupCanSend(settings[0]!)).toBe(false);
    expect(followupCanSend({ ...settings[0]!, enabled: true, confirmedAt: null })).toBe(false);
    expect(followupCanSend({ ...settings[0]!, enabled: true, confirmedAt: "2027-01-02T10:00:00Z" })).toBe(true);
  });

  it("calcule les échéances sans renvoyer deux fois la même clé", () => {
    expect(depositFollowupDue("2027-06-01", 3, "2027-06-04")).toBe(true);
    expect(depositFollowupDue("2027-06-01", 3, "2027-06-03")).toBe(false);
    expect(balanceFollowupDue("2027-07-12", 0, "2027-06-12")).toBe(true);
    expect(questionnaireFollowupDue("2027-07-12", 0, "2027-04-12")).toBe(true);
    expect(galleryExpiryFollowupDue("2027-08-01T00:00:00Z", 7, "2027-07-25")).toBe(true);
    expect(followupEventKey("deposit_unpaid", "w1", "2027-06-04")).toBe("deposit_unpaid:w1:2027-06-04");
  });

  it("prépare un aperçu avec le nom du couple", () => {
    const preview = followupPreview({
      kind: "balance_d30",
      enabled: false,
      delayDays: 0,
      subject: "Solde · {couple}",
      body: "Bonjour {couple}",
      confirmedAt: null,
    });
    expect(preview.subject).toBe("Solde · Léa & Hugo");
    expect(preview.body).toBe("Bonjour Léa & Hugo");
  });
});
