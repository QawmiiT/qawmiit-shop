import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Gift } from "lucide-react";
import { bundleSlugs, getBundle, getShippingZones } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { tk } from "@/lib/format";
import { BundlePicker } from "@/components/shop/bundle-picker";

export async function generateStaticParams() {
  return bundleSlugs();
}

export async function generateMetadata({ params }: PageProps<"/bundle/[slug]">) {
  const b = await getBundle(decodeURIComponent((await params).slug));
  return { title: b?.name ?? "Bundle", description: b?.description ?? undefined, openGraph: { images: b?.image ? [b.image] : [] } };
}

export default function Page(props: PageProps<"/bundle/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Bundle {...props} />
    </Suspense>
  );
}

async function Bundle({ params }: PageProps<"/bundle/[slug]">) {
  const [b, zones, s] = await Promise.all([getBundle(decodeURIComponent((await params).slug)), getShippingZones(), getPublicSettings()]);
  if (!b) notFound();
  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-6">
      <div className="card p-5 mb-5 flex flex-wrap items-center gap-4">
        <Gift size={36} className="text-brand" />
        <div className="flex-1 min-w-60">
          <h1 className="text-2xl font-bold">{b.name}</h1>
          {b.description && <p className="text-sm text-slate-600 mt-1">{b.description}</p>}
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">যেকোনো {b.item_count}টি</p>
          <p className="text-3xl font-extrabold text-brand">{tk(b.price)}</p>
        </div>
      </div>
      <BundlePicker bundle={{ id: b.id, price: b.price, count: b.item_count, name: b.name }} products={b.products} zones={zones} settings={s} />
    </div>
  );
}
