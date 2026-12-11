import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/catalog";
import { markdown } from "@/lib/markdown";
import { fmtDate } from "@/lib/format";

export async function generateStaticParams() {
  const p = await getPosts();
  return p.length ? p.map((x) => ({ slug: x.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const p = await getPost(decodeURIComponent((await params).slug));
  return { title: p?.seo_title || p?.title, description: p?.seo_desc || p?.excerpt || undefined, openGraph: { images: p?.cover ? [p.cover] : undefined, type: "article" } };
}

export default function Page(props: PageProps<"/blog/[slug]">) {
  return <Suspense fallback={<div className="min-h-[60vh]" />}><Post {...props} /></Suspense>;
}

async function Post({ params }: PageProps<"/blog/[slug]">) {
  const p = await getPost(decodeURIComponent((await params).slug));
  if (!p) notFound();
  const ld = { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, image: p.cover ?? undefined, datePublished: p.created_at, description: p.excerpt ?? undefined };
  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      {p.category && <p className="text-sm text-brand font-semibold">{p.category}</p>}
      <h1 className="text-3xl font-bold mt-1">{p.title}</h1>
      <p className="text-sm text-slate-500 mt-2">{fmtDate(p.created_at)}</p>
      {p.cover && <div className="relative aspect-video mt-5 rounded-[var(--radius)] overflow-hidden"><Image src={p.cover} alt={p.title} fill preload sizes="(max-width:768px) 100vw, 768px" className="object-cover" /></div>}
      <div className="prose-shop mt-6" dangerouslySetInnerHTML={{ __html: markdown(p.content) }} />
    </article>
  );
}
