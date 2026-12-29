import type { MediaValue } from "emdash";

/** Address of the original picture, used when a visitor enlarges it. */
export function pictureAddress(image: MediaValue): string {
  if (image.src) return image.src;
  const key = image.meta?.["storageKey"] ?? image.id;
  return `/_emdash/api/media/file/${key}`;
}
