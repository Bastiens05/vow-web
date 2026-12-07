import { describe, expect, it } from "vitest";
import { coupleInviteContent } from "./couple-invite-mail";

describe("couple invite mail", () => {
  it("names the vendor and keeps the app link", () => {
    const mail = coupleInviteContent({ inviterName: "Atelier Lumière", url: "https://vow-web.vercel.app/invitation/abc" });
    expect(mail.subject).toBe("Atelier Lumière vous invite sur Ringlink");
    expect(mail.body).toContain("gratuit pour vous");
    expect(mail.buttonUrl).toBe("https://vow-web.vercel.app/invitation/abc");
    expect(mail.footer).toContain("Atelier Lumière vous a invités");
    expect(mail.footer).toContain("contact@ringlink.fr");
  });
});
