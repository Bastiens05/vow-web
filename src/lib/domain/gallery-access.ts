export function canAccessPrivateGallery(input: {
  couple: boolean;
  vendorCategory: string | null | undefined;
}): boolean {
  return input.couple || input.vendorCategory === "photographer";
}
