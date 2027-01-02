import { describe, expect, it } from "vitest";
import { galleryKeyBelongsToWedding } from "./gallery-keys";

describe("galleryKeyBelongsToWedding", () => {
  const weddingId = "11111111-1111-4111-8111-111111111111";
  const userId = "22222222-2222-4222-8222-222222222222";
  const vendorId = "33333333-3333-4333-8333-333333333333";

  it("accepte une clé Supabase du mariage et de l'utilisateur", () => {
    expect(
      galleryKeyBelongsToWedding({
        key: `${weddingId}/${userId}/photo/hd.jpg`,
        weddingId,
        userId,
        vendorId,
      }),
    ).toBe(true);
  });

  it("accepte une clé R2 du prestataire et du mariage", () => {
    expect(
      galleryKeyBelongsToWedding({
        key: `vendor/${vendorId}/wedding/${weddingId}/original/photo.jpg`,
        weddingId,
        userId,
        vendorId,
      }),
    ).toBe(true);
  });

  it("refuse la clé d'un autre mariage ou un chemin relatif", () => {
    expect(
      galleryKeyBelongsToWedding({
        key: `vendor/${vendorId}/wedding/44444444-4444-4444-8444-444444444444/original/photo.jpg`,
        weddingId,
        userId,
        vendorId,
      }),
    ).toBe(false);
    expect(
      galleryKeyBelongsToWedding({
        key: `${weddingId}/../secret.jpg`,
        weddingId,
        userId,
        vendorId,
      }),
    ).toBe(false);
  });
});
