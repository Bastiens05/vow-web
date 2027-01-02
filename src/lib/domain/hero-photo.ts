export const DEFAULT_HERO_SRC = "/mockup/couple.jpg";
export const HERO_PHOTO_CAPTION = "ringlink-hero";
export const HERO_PHOTO_MAX_EDGE = 2400;

export function isHeroPhotoCaption(caption: string | null | undefined): boolean {
  return caption === HERO_PHOTO_CAPTION;
}

export function withoutHeroPhotos<T extends { caption: string }>(photos: T[]): T[] {
  return photos.filter((photo) => !isHeroPhotoCaption(photo.caption));
}
