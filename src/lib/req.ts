export function clientIp(req: Request) {
  const f = req.headers.get("x-forwarded-for");
  return (f ? f.split(",")[0].trim() : req.headers.get("x-real-ip")) || null;
}
export const jsonError = (error: string, status = 400) => Response.json({ error }, { status });
