import { apiAuth, unauthorized } from "@/lib/api-auth";
import { q } from "@/lib/db";

/** GET /api/v1/products?limit=100&page=1 */
export async function GET(req: Request) {
  if (!(await apiAuth(req, "products:read"))) return unauthorized();
  const u = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(u.searchParams.get("limit")) || 100));
  const page = Math.max(1, Number(u.searchParams.get("page")) || 1);
  const rows = await q(
    `SELECT id, name, slug, sku, price, sale_price, stock, sold, active, JSON_VALUE(images,'$[0]') image, category_id, updated_at
       FROM products ORDER BY id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
  );
  return Response.json({ data: rows, page });
}
