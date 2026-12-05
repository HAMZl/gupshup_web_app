import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_UPLOAD_DIR } from "@/lib/storage";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

/** Serves locally stored uploads. In production with Vercel Blob, images are served from the Blob CDN instead. */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const segments = (await ctx.params).path;
  const file = path.resolve(LOCAL_UPLOAD_DIR, ...segments);
  const type = TYPES[path.extname(file)];
  // Block path traversal and anything that isn't one of our image types.
  if (!file.startsWith(LOCAL_UPLOAD_DIR + path.sep) || !type) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const data = await readFile(file);
    return new Response(data, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
