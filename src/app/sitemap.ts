import type { MetadataRoute } from "next";
import { getCategories, getFeedProducts, getFooterPages, getPosts } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [cats, products, pages, posts] = await Promise.all([getCategories(), getFeedProducts(), getFooterPages(), getPosts()]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.8 },
    ...cats.map((c) => ({ url: `${base}/category/${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.9, images: p.images.slice(0, 1).map((i) => (i.startsWith("http") ? i : base + i)) })),
    { url: `${base}/blog`, changeFrequency: "weekly" as const, priority: 0.5 },
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...pages.map((p) => ({ url: `${base}/page/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
