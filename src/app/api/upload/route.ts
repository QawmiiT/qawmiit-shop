import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { getAdmin } from "@/lib/auth";
import { jsonError } from "@/lib/req";
import { uploadDir } from "@/lib/uploads";

const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif"} as Record<string, string>;

export async function POST(req: Request) {
  if (!(await getAdmin())) return jsonError("Unauthorized", 401);
  const form = await req.formData();
  const urls: string[] = [];
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  for (const f of form.getAll("files")) {
    if (!(f instanceof File)) continue;
    const ext = ALLOWED[f.type];
    if (!ext || f.size > 5 * 1024 * 1024) return jsonError("শুধু ৫MB পর্যন্ত ছবি (jpg, png, webp, avif, gif) আপলোড করা যাবে");
    const name = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    urls.push(`/uploads/${name}`);
  }
  return Response.json({ urls });
}
