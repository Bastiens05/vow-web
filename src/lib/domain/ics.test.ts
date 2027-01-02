import ICAL from "ical.js";
import { describe, expect, it } from "vitest";
import { parseEvents, renderIcs, utcDateStamp } from "./ics";

const SAMPLE = [
  { uid: "w@vow", title: "Léa & Hugo", start: "2027-06-19", end: null, allDay: true },
  { uid: "s@vow", title: "Cérémonie", start: "2027-06-19T16:00:00", end: "2027-06-19T17:00:00", allDay: false },
] as const;

function validateIcalendar(ics: string) {
  const parsed = ICAL.parse(ics);
  const calendar = new ICAL.Component(parsed);
  expect(calendar.name).toBe("vcalendar");
  const events = calendar.getAllSubcomponents("vevent");
  expect(events.length).toBeGreaterThan(0);
  for (const event of events) {
    const uid = event.getFirstPropertyValue("uid");
    const dtstamp = event.getFirstProperty("dtstamp");
    expect(typeof uid).toBe("string");
    expect(String(uid).length).toBeGreaterThan(0);
    expect(dtstamp).toBeTruthy();
    const stamp = dtstamp?.getFirstValue();
    expect(stamp).toBeInstanceOf(ICAL.Time);
    expect((stamp as ICAL.Time).zone?.tzid === "UTC" || String(dtstamp?.getFirstValue()).includes("Z") || dtstamp?.getParameter("value") !== "DATE").toBe(true);
    expect(event.getFirstPropertyValue("dtstart")).toBeTruthy();
  }
  return events;
}

describe("renderIcs", () => {
  it("writes an all-day wedding and a timed step", () => {
    const ics = renderIcs([...SAMPLE], new Date("2027-01-02T13:40:00.000Z"));
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270619");
    expect(ics).toContain("DTSTART:20270619T160000");
    expect(ics).toContain("SUMMARY:Cérémonie");
    expect(ics).toContain("DTSTAMP:20270102T134000Z");
    expect(ics.endsWith("\r\n")).toBe(true);
  });

  it("keeps a stable UID and a UTC DTSTAMP on every VEVENT", () => {
    const now = new Date("2027-01-02T13:40:00.000Z");
    const first = renderIcs([...SAMPLE], now);
    const second = renderIcs([...SAMPLE], now);
    expect(first).toBe(second);
    expect(utcDateStamp(now)).toBe("20270102T134000Z");
    const events = validateIcalendar(first);
    expect(events.map((event) => event.getFirstPropertyValue("uid"))).toEqual(["w@vow", "s@vow"]);
    for (const event of events) {
      expect(String(event.getFirstProperty("dtstamp")?.getFirstValue())).toMatch(/2027-01-02T13:40:00/);
    }
  });

  it("passes an iCalendar parser used as a validator", () => {
    const ics = renderIcs(
      [
        ...SAMPLE,
        {
          uid: "long@vow",
          title: "Rendez-vous · Camille Test avec un intitulé volontairement très long pour le pliage RFC 5545",
          start: "2027-06-20T10:00:00",
          end: "2027-06-20T11:00:00",
          allDay: false,
        },
      ],
      new Date("2027-01-02T13:40:00.000Z"),
    );
    expect(() => validateIcalendar(ics)).not.toThrow();
    for (const line of ics.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("ignores rows that are not events", () => {
    expect(parseEvents([{ uid: "a", title: "A", start: "2027-01-01", allDay: true }, null, { title: "no" }])).toHaveLength(1);
  });
});
