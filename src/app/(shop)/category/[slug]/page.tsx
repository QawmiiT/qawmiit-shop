import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategory, getCategories, getCategoryProducts } from "@/lib/catalog";
import { Listing, ListingSkeleton } from "@/components/shop/listing";

export async function generateStaticParams() {
  const cats = await getCategories();
  return cats.length ? cats.map((c) => ({ slug: c.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const c = await getCategory(decodeURIComponent((await params).slug));
  return { title: c?.name ?? "ক্যাটাগরি", alternates: { canonical: `/category/${c?.slug}` } };
}

export default function Page(props: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PageProps<"/category/[slug]">) {
  const c = await getCategory(decodeURIComponent((await params).slug));
  if (!c) notFound();
  const [items, cats] = await Promise.all([getCategoryProducts(c.id), getCategories()]);
  return <Listing title={c.name} items={items} subs={cats.filter((x) => x.parent_id === c.id)} />;
}
