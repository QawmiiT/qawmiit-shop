import { Suspense } from "react";
import { getLanding } from "@/lib/catalog";
import { q } from "@/lib/db";
import { cacheLife, cacheTag } from "next/cache";
import { LandingView } from "@/components/shop/landing-view";

async function landingSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("landing");
  const r = await q<{ slug: string }>("SELECT slug FROM landing_pages WHERE active ORDER BY id DESC LIMIT 20");
  return r.length ? r : [{ slug: "_" }];
}

export async function generateStaticParams() {
  return landingSlugs();
}

export async function generateMetadata({ params }: PageProps<"/lp/[slug]">) {
  const lp = await getLanding((await params).slug);
  return { title: lp?.title, openGraph: { images: lp?.product?.images.slice(0, 1) } };
}

export default function Page(props: PageProps<"/lp/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Landing {...props} />
    </Suspense>
  );
}

async function Landing({ params }: PageProps<"/lp/[slug]">) {
  return <LandingView slug={decodeURIComponent((await params).slug)} />;
}
