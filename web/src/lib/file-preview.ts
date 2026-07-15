export function isImageMime(mimeType: string) {
  return mimeType.startsWith("image/");
}

export function isPdfMime(mimeType: string, fileName?: string) {
  return (
    mimeType === "application/pdf" ||
    Boolean(fileName?.toLowerCase().endsWith(".pdf"))
  );
}

export function canPreviewInline(mimeType: string, fileName?: string) {
  return isImageMime(mimeType) || isPdfMime(mimeType, fileName);
}
