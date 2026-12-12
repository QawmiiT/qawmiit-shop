import { readFile } from "fs/promises";
import path from "path";
import { uploadDir } from "@/lib/uploads";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif" };

/** Serves admin-uploaded images from UPLOAD_DIR (files added after build aren't served from /public). */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[file]">) {
  const { file } = await ctx.params;
  const m = /^[a-f0-9-]{36}\.(jpg|png|webp|avif|gif)$/.exec(file);
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(path.join(uploadDir(), file));
    return new Response(body, {
      headers: { "Content-Type": TYPES[m[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
