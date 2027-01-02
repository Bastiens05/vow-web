import { describe, expect, it } from "vitest";
import { albumFavoriteLabel, canToggleAlbumFavorite } from "./gallery-album";

describe("favoris album", () => {
  it("bloque l'ajout au-delà de la limite du photographe", () => {
    expect(canToggleAlbumFavorite({ currentlyFavorite: false, count: 40, limit: 40, validated: false })).toContain("40");
    expect(canToggleAlbumFavorite({ currentlyFavorite: true, count: 40, limit: 40, validated: false })).toBeNull();
    expect(canToggleAlbumFavorite({ currentlyFavorite: false, count: 2, limit: 40, validated: true })).toContain("validée");
    expect(albumFavoriteLabel(12, 40)).toBe("12 / 40 favoris");
  });
});
