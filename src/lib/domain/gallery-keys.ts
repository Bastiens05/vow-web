/** Vérifie qu'une clé d'objet galerie appartient au mariage et au compte qui l'envoie. */
export function galleryKeyBelongsToWedding(input: {
  key: string;
  weddingId: string;
  userId: string;
  vendorId?: string | null;
}): boolean {
  const key = input.key.trim();
  if (!key || key.includes("..") || key.startsWith("/") || key.includes("\\")) return false;
  const supabasePrefix = `${input.weddingId}/${input.userId}/`;
  if (key.startsWith(supabasePrefix)) return true;
  if (input.vendorId) {
    const r2Prefix = `vendor/${input.vendorId}/wedding/${input.weddingId}/`;
    if (key.startsWith(r2Prefix)) return true;
  }
  return false;
}
