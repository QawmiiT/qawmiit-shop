import "server-only";
import { q } from "./db";

export type PickProduct = { id: number; name: string; sku: string | null; price: number; image: string | null; stock: number; variants: { id: number; name: string; price: number; stock: number }[] };

export async function productsForPicker(): Promise<PickProduct[]> {
  return q<PickProduct>(
    `SELECT p.id, p.name, p.sku, CASE WHEN p.sale_price > 0 AND p.sale_price < p.price THEN p.sale_price ELSE p.price END AS price, JSON_VALUE(p.images, '$[0]') AS image, p.stock,
      COALESCE((SELECT JSON_ARRAYAGG(JSON_OBJECT('id', v.id, 'name', v.name, 'stock', v.stock,
        'price', COALESCE(NULLIF(v.sale_price,0), v.price, CASE WHEN p.sale_price > 0 AND p.sale_price < p.price THEN p.sale_price ELSE p.price END)) ORDER BY v.id)
        FROM product_variants v WHERE v.product_id = p.id), '[]') AS variants
     FROM products p WHERE p.active ORDER BY p.name LIMIT 3000`,
  );
}
