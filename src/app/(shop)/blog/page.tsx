import Link from "next/link";
import Image from "next/image";
import { getPosts } from "@/lib/catalog";

export const metadata = { title: "ব্লগ", alternates: { canonical: "/blog" } };

export default async function Page() {
  const posts = await getPosts();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">ব্লগ</h1>
      {!posts.length && <p className="text-slate-500">শীঘ্রই আসছে।</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map((p, i) => (
          <Link key={p.id} href={`/blog/${p.slug}`} prefetch={false} className="card overflow-hidden hover:shadow-md">
            <div className="relative aspect-video bg-slate-100">{p.cover && <Image src={p.cover} alt="" fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover" loading={i < 2 ? "eager" : "lazy"} />}</div>
            <div className="p-4">
              {p.category && <p className="text-xs text-brand font-semibold">{p.category}</p>}
              <h2 className="font-bold mt-1 line-clamp-2">{p.title}</h2>
              {p.excerpt && <p className="text-sm text-slate-600 mt-1 line-clamp-3">{p.excerpt}</p>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
