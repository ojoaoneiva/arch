/** Base64 without platform globals (the core runs in the renderer, main and workers alike). */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const LOOKUP = new Map(
  Array.from({ length: ALPHABET.length }, (_, i) => [ALPHABET.charCodeAt(i), i] as const),
);

export const toBase64 = (bytes: Uint8Array): string => {
  const out: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const n = ((bytes[i] ?? 0) << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = [18, 12, 6, 0].map((shift) => ALPHABET[(n >> shift) & 63] ?? "");
    const kept = Math.min(4, Math.ceil(((bytes.length - i) * 4) / 3));
    out.push(chars.slice(0, kept).join("").padEnd(4, "="));
  }
  return out.join("");
};

/** Undefined when `text` is not canonical base64. */
export const fromBase64 = (text: string): Uint8Array | undefined => {
  const body = text.replace(/=+$/, "");
  if (body.length % 4 === 1 || text.length % 4 !== 0) return undefined;
  const out = new Uint8Array(Math.floor((body.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let at = 0;
  for (let i = 0; i < body.length; i += 1) {
    const digit = LOOKUP.get(body.charCodeAt(i));
    if (digit === undefined) return undefined;
    value = (value << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at] = (value >> bits) & 255;
      at += 1;
    }
  }
  return out;
};
