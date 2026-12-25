export type VaultShare = {
  recipientUserId: string | null;
  weddingId: string;
};

/** Un fichier du coffre prestataire n'est lisible que par son auteur, ou par la personne à qui il a été partagé. */
export function canReadVendorVaultFile(input: {
  viewerId: string;
  ownerUserId: string | null;
  viewerIsCoupleOf: (weddingId: string) => boolean;
  shares: readonly VaultShare[];
}): boolean {
  if (input.ownerUserId && input.ownerUserId === input.viewerId) return true;
  return input.shares.some((share) => {
    if (share.recipientUserId === input.viewerId) return true;
    return share.recipientUserId === null && input.viewerIsCoupleOf(share.weddingId);
  });
}
