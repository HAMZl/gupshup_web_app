import { IMAGE_MAX_BYTES } from "./limits";

const SIGNATURES: { type: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { type: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    type: "image/png",
    ext: "png",
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  { type: "image/gif", ext: "gif", test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  {
    type: "image/webp",
    ext: "webp",
    test: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

export type ImageCheck = { ok: true; type: string; ext: string } | { ok: false; error: string };

/** Identify an image by its magic bytes rather than trusting the browser-supplied MIME type. */
export function checkImage(bytes: Uint8Array): ImageCheck {
  if (bytes.byteLength === 0) return { ok: false, error: "The image is empty" };
  if (bytes.byteLength > IMAGE_MAX_BYTES) return { ok: false, error: "Images must be 4 MB or smaller" };
  const match = SIGNATURES.find((s) => s.test(bytes));
  if (!match) return { ok: false, error: "Use a JPEG, PNG, GIF or WebP image" };
  return { ok: true, type: match.type, ext: match.ext };
}
