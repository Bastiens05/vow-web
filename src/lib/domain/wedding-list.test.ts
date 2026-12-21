import { describe, expect, it } from "vitest";
import { weddingListRequested } from "./wedding-list";

describe("weddingListRequested", () => {
  it("ouvre la grille complète seulement avec all=1", () => {
    expect(weddingListRequested("1")).toBe(true);
    expect(weddingListRequested(undefined)).toBe(false);
    expect(weddingListRequested("0")).toBe(false);
  });
});
