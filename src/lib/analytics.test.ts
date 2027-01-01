import { describe, expect, it } from "vitest";
import { gaMeasurementId } from "./analytics";

describe("gaMeasurementId", () => {
  it("reads the Vercel name NEXT_PUBLIC_GA_ID", () => {
    expect(gaMeasurementId({ NEXT_PUBLIC_GA_ID: "G-NC1M8FRSXF" })).toBe("G-NC1M8FRSXF");
  });

  it("falls back to NEXT_PUBLIC_GA_MEASUREMENT_ID", () => {
    expect(gaMeasurementId({ NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST" })).toBe("G-TEST");
  });

  it("returns empty when neither name is set", () => {
    expect(gaMeasurementId({})).toBe("");
  });
});
