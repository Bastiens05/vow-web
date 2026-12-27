import { describe, expect, it } from "vitest";
import { crc32, uniqueZipName, zipStore } from "./zip-store";

describe("zipStore", () => {
  it("conserve les octets d'origine dans une archive sans compression", () => {
    const payload = new TextEncoder().encode("photo-hd");
    const archive = zipStore([{ name: "finale.jpg", data: payload }]);
    expect(archive[0]).toBe(0x50);
    expect(archive[1]).toBe(0x4b);
    expect(new TextDecoder().decode(archive)).toContain("finale.jpg");
    expect(new TextDecoder().decode(archive)).toContain("photo-hd");
    expect(crc32(payload)).toBeGreaterThan(0);
  });

  it("évite les noms en double", () => {
    const used = new Set<string>();
    expect(uniqueZipName("film.mp4", used)).toBe("film.mp4");
    expect(uniqueZipName("film.mp4", used)).toBe("film-2.mp4");
  });
});
