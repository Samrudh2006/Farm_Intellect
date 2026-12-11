/**
 * A file input read with FileReader gives a data URL. The edge functions want
 * the raw base64 and the mime type separately, so this splits one into the
 * other and falls back to a plain base64 string when no prefix is present.
 */
export function dataUrlParts(
  dataUrl: string,
  fallbackMime = "image/jpeg"
): { base64: string; mimeType: string } {
  const match = /^data:([^;,]+)[^,]*,(.*)$/s.exec(dataUrl);
  if (!match) return { base64: dataUrl, mimeType: fallbackMime };
  return { base64: match[2], mimeType: match[1] || fallbackMime };
}
