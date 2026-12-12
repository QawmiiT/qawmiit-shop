import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getPage, getFooterPages } from "@/lib/catalog";

export async function generateStaticParams() {
  const p = await getFooterPages();
  return p.length ? p.map((x) => ({ slug: x.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/page/[slug]">) {
  const p = await getPage((await params).slug);
  return { title: p?.title };
}

export default function Page(props: PageProps<"/page/[slug]">) {
  return (
    <Suspense fallback={null}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PageProps<"/page/[slug]">) {
  const p = await getPage((await params).slug);
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">{p.title}</h1>
      <div className="card p-6 prose-shop whitespace-pre-line">{p.content}</div>
    </article>
  );
}
