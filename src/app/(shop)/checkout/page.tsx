import { getShippingZones } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { CheckoutForm } from "@/components/shop/checkout-form";

export const metadata = { title: "চেকআউট", robots: { index: false } };

export default async function Page() {
  const [zones, s] = await Promise.all([getShippingZones(), getPublicSettings()]);
  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-4 py-6">
      <h1 className="text-2xl font-bold mb-1">{String(s.sf.checkout?.title || "অর্ডার করতে নিচের তথ্যগুলো দিন")}</h1>
      <p className="text-sm text-slate-500 mb-5">শুধু নাম, মোবাইল ও ঠিকানা দিলেই অর্ডার হয়ে যাবে।</p>
      <CheckoutForm zones={zones} payments={s.payments} checkout={s.checkout} discounts={s.discounts} qtyLimit={s.qtyLimit} requireDistrict={s.requireDistrict} sf={s.sf.checkout} />
    </div>
  );
}
