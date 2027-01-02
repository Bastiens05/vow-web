import { describe, expect, it } from "vitest";
import { calendarFeedLooksPrivate, calendarFeedUrl } from "./calendar-feed";

describe("lien d'agenda", () => {
  it("compose une URL absolue sans exposer autre chose que le jeton privé", () => {
    const url = calendarFeedUrl("https://ringlink.fr/", "abcdabcdabcdabcdabcdabcdabcdabcd");
    expect(url).toBe("https://ringlink.fr/api/calendar/abcdabcdabcdabcdabcdabcdabcdabcd");
    expect(calendarFeedLooksPrivate(url)).toBe(true);
  });
});
