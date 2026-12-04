/** URLs of the signed-in photo routes (FR1.2, NFR3). Thumbnails for lists, display copies for full view. */
export function thumbUrl(photoId: string): string {
  return `/api/photos/${photoId}/thumb`;
}

export function displayUrl(photoId: string): string {
  return `/api/photos/${photoId}/display`;
}

export function backgroundUrl(chapterId: string, version: string): string {
  return `/api/chapters/${chapterId}/background?v=${encodeURIComponent(version)}`;
}
