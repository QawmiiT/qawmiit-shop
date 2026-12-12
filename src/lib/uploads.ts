import path from "path";

/** Where admin uploads are stored. Keep it on a persistent disk/volume in production. */
export function uploadDir() {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
}
