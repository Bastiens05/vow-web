import { describe, expect, it } from "vitest";
import { VENDOR_CATEGORIES } from "./categories";
import { questionFields, questionTemplate } from "./questions";

describe("questionTemplate", () => {
  it("has a few questions for every trade", () => {
    for (const category of VENDOR_CATEGORIES) {
      const prompts = questionTemplate(category);
      expect(prompts.length).toBeGreaterThanOrEqual(3);
      expect(new Set(prompts).size).toBe(prompts.length);
      const fields = questionFields(category);
      expect(fields.map((field) => field.prompt)).toEqual(prompts);
      expect(fields.every((field) => ["text", "choice", "date", "yesno"].includes(field.field))).toBe(true);
    }
  });
});
