import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coupleGreetingName, greetingLine } from "@/lib/domain/auth-confirm";

describe("invitation couple", () => {
  it("enregistre le mot de passe choisi après l'invitation", () => {
    const auth = readFileSync("src/server/actions/auth.ts", "utf8");
    const link = readFileSync("src/server/invitation-link.ts", "utf8");
    expect(auth).toContain("applyInvitedPassword");
    expect(auth).toContain("updateUser({ password");
    expect(link).toContain("email_confirm: true");
    expect(link).toContain("password");
  });

  it("salue le couple par les prénoms dans le mail d'invitation", () => {
    expect(greetingLine(coupleGreetingName("Lina", "Tom"))).toBe("Bonjour Lina et Tom,");
    const mail = readFileSync("src/server/product-mail.ts", "utf8");
    const queued = readFileSync("src/server/couple-notify.ts", "utf8");
    expect(mail).toContain("greetingLine(coupleGreetingName");
    expect(queued).toContain("greetingLine(coupleGreetingName");
    expect(mail).toContain("heading: greeting");
  });

  it("propose connexion et nouveau lien si l'invitation a déjà servi", () => {
    const page = readFileSync("src/app/(chrome)/invitation/[token]/page.tsx", "utf8");
    const confirm = readFileSync("src/app/(chrome)/auth/confirm/route.ts", "utf8");
    expect(page).toContain("Se connecter");
    expect(page).toContain("Recevoir un nouveau lien");
    expect(page).toContain('query.lien === "utilise"');
    expect(confirm).toContain("lien=utilise");
  });
});
