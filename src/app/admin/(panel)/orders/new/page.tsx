import { PlusCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { productsForPicker } from "@/lib/admin-data";
import { PageHead } from "@/components/admin/ui";
import { OrderBuilder } from "@/components/admin/order-builder";

export const metadata = { title: "নতুন অর্ডার (ম্যানুয়াল)" };

export default async function Page() {
  await requireAdmin("orders");
  const [products, zones] = await Promise.all([productsForPicker(), q<{ id: number; name: string; charge: number }>("SELECT id, name, charge FROM shipping_zones WHERE active ORDER BY sort")]);
  return (
    <div>
      <PageHead title="নতুন অর্ডার (ম্যানুয়াল)" icon={PlusCircle} />
      <OrderBuilder products={products} zones={zones} mode="manual" />
    </div>
  );
}
