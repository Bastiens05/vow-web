import { describe, expect, it } from "vitest";
import { seasonListBucket, seasonListMatches } from "./season-list";

describe("liste des mariages", () => {
  it("range chaque mariage dans un seul filtre", () => {
    expect(seasonListBucket({ weddingDate: null, quoteStatuses: ["accepted"] })).toBe("undated");
    expect(seasonListBucket({ weddingDate: "2027-06-19", quoteStatuses: ["accepted"] })).toBe("signed");
    expect(seasonListBucket({ weddingDate: "2027-06-19", quoteStatuses: ["sent"] })).toBe("sent");
    expect(seasonListBucket({ weddingDate: "2027-06-19", quoteStatuses: [] })).toBe("open");
    expect(seasonListMatches("all", { weddingDate: "2027-06-19", quoteStatuses: [] })).toBe(true);
    expect(seasonListMatches("signed", { weddingDate: "2027-06-19", quoteStatuses: ["sent"] })).toBe(false);
  });
});
