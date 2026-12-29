/** File types the website accepts, with the first bytes of a real file. */
const SIGNATURES: Record<string, (text: string) => boolean> = {
  "image/jpeg": (text) => text.startsWith("\xff\xd8\xff"),
  "image/png": (text) => text.startsWith("\x89PNG\r\n\x1a\n"),
  "image/gif": (text) => /^GIF8[79]a/.test(text),
  "image/webp": (text) => text.startsWith("RIFF") && text.startsWith("WEBP", 8),
  "image/avif": (text) => /^ftypavi[fs]/.test(text.slice(4)),
  "application/pdf": (text) => text.startsWith("%PDF-"),
};

export const UPLOAD_MESSAGE =
  "The file was not saved. Use a JPG, PNG, WebP, GIF, AVIF or PDF file of up to 25 MB.";

/** Looks inside the file, because its name and type can be changed by anyone. */
export function fileMatchesType(type: string, bytes: Uint8Array): boolean {
  const start = String.fromCharCode(...bytes.subarray(0, 16));
  return SIGNATURES[type]?.(start) ?? false;
}
