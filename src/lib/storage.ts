import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { randomToken } from "./crypto";
import { checkImage } from "./image";

export class UploadError extends Error {}

/** Local-disk uploads (development / self-hosting), served by app/uploads/[...path]/route.ts. */
export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");

/** Validate and store an uploaded image, returning its public URL. */
export async function saveImage(file: File, folder: "posts" | "avatars"): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkImage(bytes);
  if (!check.ok) throw new UploadError(check.error);
  const name = `${folder}/${randomToken().slice(0, 24)}.${check.ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, Buffer.from(bytes), { access: "public", contentType: check.type });
    return blob.url;
  }
  if (process.env.VERCEL) throw new UploadError("Image storage is not configured");

  await mkdir(path.join(LOCAL_UPLOAD_DIR, folder), { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, name), bytes);
  return `/uploads/${name}`;
}

/** Read an optional file field: browsers send an empty File when nothing was chosen. */
export function optionalFile(value: FormDataEntryValue | null): File | null {
  return value instanceof File && value.size > 0 ? value : null;
}
