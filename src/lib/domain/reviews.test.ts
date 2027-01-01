import { describe, expect, it } from "vitest";
import {
  REVIEW_FLAG_REASONS,
  REVIEW_VERIFICATION,
  isReviewFlagReason,
  reviewFlagLabel,
  reviewIsPublic,
} from "./reviews";

describe("avis clients", () => {
  it("n'accepte que les quatre motifs de signalement", () => {
    expect(REVIEW_FLAG_REASONS.map((reason) => reason.id)).toEqual([
      "abuse",
      "personal_data",
      "off_topic",
      "suspected_fake",
    ]);
    expect(isReviewFlagReason("abuse")).toBe(true);
    expect(isReviewFlagReason("rejected")).toBe(false);
    expect(reviewFlagLabel("personal_data")).toBe("Données personnelles");
  });

  it("garde visibles les avis publiés et signalés", () => {
    expect(reviewIsPublic("published")).toBe(true);
    expect(reviewIsPublic("flagged")).toBe(true);
    expect(reviewIsPublic("rejected")).toBe(false);
    expect(reviewIsPublic("hidden")).toBe(false);
    expect(reviewIsPublic("pending")).toBe(false);
  });

  it("affiche la méthode de contrôle exigée", () => {
    expect(REVIEW_VERIFICATION).toBe(
      "Avis vérifié : déposé par un couple client du mariage via Ringlink",
    );
  });
});
