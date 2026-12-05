import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";

const TEXT = 4.5;
const LARGE = 3;

describe("contraste de la charte", () => {
  it("passe WCAG AA pour le texte, le secondaire et le bouton", () => {
    expect(contrastRatio("#121417", "#F4F5F7")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#121417", "#FFFFFF")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#3E4651", "#F4F5F7")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#3E4651", "#FFFFFF")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#F4F5F7", "#121417")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#FFFFFF", "#1F4E79")).toBeGreaterThanOrEqual(TEXT);
  });
});
