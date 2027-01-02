import { describe, expect, it } from "vitest";
import {
  calendarFeedLooksPrivate,
  calendarFeedUrl,
  calendarWebcalUrl,
  googleCalendarSubscribeUrl,
  outlookCalendarSubscribeUrl,
  publicCalendarOrigin,
} from "./calendar-feed";

describe("lien d'agenda", () => {
  it("compose une URL absolue sans exposer autre chose que le jeton privé", () => {
    const url = calendarFeedUrl("https://ringlink.fr/", "abcdabcdabcdabcdabcdabcdabcdabcd");
    expect(url).toBe("https://ringlink.fr/api/calendar/abcdabcdabcdabcdabcdabcdabcdabcd");
    expect(calendarFeedLooksPrivate(url)).toBe(true);
  });

  it("n'utilise jamais localhost et préfère l'hôte de preview", () => {
    expect(
      publicCalendarOrigin({
        requestOrigin: "http://127.0.0.1:3000",
        vercelEnv: "preview",
        vercelUrl: "vow-web-git-cursor-remarques-1er-janvier-selliers-projects.vercel.app",
        siteUrl: "http://localhost:3000",
      }),
    ).toBe("https://vow-web-git-cursor-remarques-1er-janvier-selliers-projects.vercel.app");
    expect(publicCalendarOrigin({ requestOrigin: "https://ringlink.fr", siteUrl: "https://vow-web.vercel.app" })).toBe(
      "https://ringlink.fr",
    );
    expect(publicCalendarOrigin({ requestOrigin: "http://localhost:3000", siteUrl: "https://ringlink.fr" })).toBe(
      "https://ringlink.fr",
    );
  });

  it("prépare les liens d'abonnement Apple, Google Agenda et Outlook", () => {
    const httpsUrl = "https://ringlink.fr/api/calendar/abcdabcdabcdabcdabcdabcdabcdabcd";
    expect(calendarWebcalUrl(httpsUrl)).toBe("webcal://ringlink.fr/api/calendar/abcdabcdabcdabcdabcdabcdabcdabcd");
    expect(googleCalendarSubscribeUrl(httpsUrl)).toBe(
      "https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fringlink.fr%2Fapi%2Fcalendar%2Fabcdabcdabcdabcdabcdabcdabcdabcd",
    );
    expect(outlookCalendarSubscribeUrl(httpsUrl)).toContain("https://outlook.live.com/calendar/0/addfromweb?");
    expect(outlookCalendarSubscribeUrl(httpsUrl)).toContain("name=Ringlink");
  });
});
