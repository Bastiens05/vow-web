import { describe, expect, it } from "vitest";
import { lifecycleNotificationMail, notificationEmails } from "./notification-emails";

describe("salutations", () => {
  it("n'écrit pas Bonjour Bonjour et accepte un prénom de couple", () => {
    const anonymous = notificationEmails.newMessage({ firstName: "", sender: "Studio" });
    const named = notificationEmails.newMessage({ firstName: "Léa et Tom", sender: "Studio" });
    expect(anonymous.body.startsWith("Bonjour,")).toBe(true);
    expect(anonymous.body).not.toContain("Bonjour Bonjour");
    expect(named.body.startsWith("Bonjour Léa et Tom,")).toBe(true);
  });
});

describe("modèles d'essai", () => {
  it("annonce J-1 avec le vouvoiement, sans reprendre le texte des 3 jours", () => {
    const mail = notificationEmails.trialJ1({ firstName: "Camille", date: "16 janvier 2027" });
    expect(mail.subject).toMatch(/demain/);
    expect(mail.heading).toMatch(/demain/);
    expect(mail.body).toContain("vous");
    expect(mail.body).not.toMatch(/3 jours/);
    expect(mail.subject).not.toMatch(/3 jours/);
  });

  it("distingue J-7 et J-1 avant suppression", () => {
    const j7 = notificationEmails.purgeWarning({ firstName: "Camille", days: 7, limit: "15 février 2027" });
    const j1 = notificationEmails.purgeWarning({ firstName: "Camille", days: 1, limit: "15 février 2027" });
    expect(j7.subject).toMatch(/7 jours/);
    expect(j7.body).toMatch(/7 jours/);
    expect(j7.body).toContain("vous");
    expect(j1.subject).toMatch(/demain/);
    expect(j1.body).toMatch(/Demain/);
    expect(j1.body).not.toMatch(/7 jours/);
  });

  it("choisit le modèle J-1 de l'essai au lieu du repli J-3", () => {
    const mail = lifecycleNotificationMail("trial_j1", {
      firstName: "Camille",
      date: "16 janvier 2027",
      limit: "15 février 2027",
    });
    expect(mail?.subject).toBe("Votre essai Ringlink Pro se termine demain");
    expect(lifecycleNotificationMail("inconnu", { firstName: "Camille", date: "x", limit: "y" })).toBeNull();
  });
});
