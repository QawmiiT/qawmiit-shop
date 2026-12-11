import { getListingProducts } from "@/lib/catalog";
import { Listing } from "@/components/shop/listing";

export const metadata = { title: "সব পণ্য", alternates: { canonical: "/products" } };

export default async function Page() {
  return <Listing title="সব পণ্য" items={await getListingProducts()} />;
}
