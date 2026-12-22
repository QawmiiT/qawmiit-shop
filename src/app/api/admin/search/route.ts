import { getAdmin, can } from "@/lib/auth";
import { q } from "@/lib/db";

/** Admin quick search: orders, customers and products matching 2+ letters (name, phone, order no, SKU). */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const term = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (term.length < 2) return Response.json({ orders: [], customers: [], products: [] });
  const like = `%${term.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
  const digits = term.replace(/\D/g, "");
  const phone = digits.length >= 3 ? `%${digits}%` : like;
  const mine = admin.role === "staff" ? "AND (assigned_to = $3 OR assigned_to IS NULL)" : "AND ($3 = $3)";
  const [orders, customers, products] = await Promise.all([
    can(admin, "orders")
      ? q<{ id: number; order_no: string; name: string; phone: string; total: number; status: string }>(
          `SELECT id, order_no, name, phone, total, status FROM orders
           WHERE status <> 'trash' AND (order_no LIKE $1 OR name LIKE $1 OR phone LIKE $2 OR courier_tracking LIKE $1) ${mine}
           ORDER BY id DESC LIMIT 6`,
          [like, phone, admin.id],
        )
      : [],
    can(admin, "customers")
      ? q<{ id: number; name: string | null; phone: string; total_orders: number }>(
          "SELECT id, name, phone, total_orders FROM customers WHERE name LIKE $1 OR phone LIKE $2 ORDER BY total_orders DESC LIMIT 5",
          [like, phone],
        )
      : [],
    can(admin, "products")
      ? q<{ id: number; name: string; sku: string | null; price: number; sale_price: number | null; stock: number | null; image: string | null }>(
          "SELECT id, name, sku, price, sale_price, stock, JSON_UNQUOTE(JSON_EXTRACT(images, '$[0]')) image FROM products WHERE name LIKE $1 OR sku LIKE $1 OR slug LIKE $1 ORDER BY id DESC LIMIT 6",
          [like],
        )
      : [],
  ]);
  return Response.json({ orders, customers, products }, { headers: { "cache-control": "no-store" } });
}
