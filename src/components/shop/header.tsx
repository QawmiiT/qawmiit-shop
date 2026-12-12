import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingCart, Phone, Menu, PackageSearch } from "lucide-react";
import { getCategories } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";
import { CartCount } from "./cart";

export async function Header({ s }: { s: PublicSettings }) {
  const cats = (await getCategories()).filter((c) => !c.parent_id);
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      {s.store.notice && (
        <div className="bg-brand text-white text-center text-xs sm:text-sm py-1.5 px-3">{s.store.notice}</div>
      )}
      <div className="mx-auto max-w-7xl px-3 sm:px-4 h-16 flex items-center gap-3">
        <details className="md:hidden relative">
          <summary className="list-none p-2 -ml-2 cursor-pointer" aria-label="মেনু">
            <Menu size={22} />
          </summary>
          <nav className="absolute left-0 top-11 w-64 card p-2 shadow-lg">
            {cats.map((c) => (
              <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="block px-3 py-2 rounded hover:bg-slate-50">
                {c.name}
              </Link>
            ))}
            <Link href="/track" className="block px-3 py-2 rounded hover:bg-slate-50">অর্ডার ট্র্যাক</Link>
          </nav>
        </details>
        <Link href="/" className="flex items-center gap-2 shrink-0" aria-label={s.store.name}>
          {s.store.logo ? (
            <Image src={s.store.logo} alt={s.store.name} width={140} height={40} className="h-9 w-auto object-contain" loading="eager" />
          ) : (
            <span className="text-xl font-extrabold text-brand">{s.store.name}</span>
          )}
        </Link>
        <form action="/search" className="flex-1 hidden sm:flex max-w-xl mx-auto">
          <label htmlFor="q" className="sr-only">পণ্য খুঁজুন</label>
          <input id="q" name="q" className="input rounded-r-none" placeholder="পণ্য খুঁজুন..." />
          <button className="btn btn-brand rounded-l-none" aria-label="Search"><Search size={18} /></button>
        </form>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link href="/search" prefetch={false} className="sm:hidden p-2" aria-label="Search"><Search size={22} /></Link>
          <a href={`tel:${s.store.phone}`} className="hidden lg:flex items-center gap-2 text-sm font-semibold">
            <Phone size={18} className="text-brand" /> {s.store.phone}
          </a>
          <Link href="/track" prefetch={false} className="hidden md:flex p-2" aria-label="অর্ডার ট্র্যাক"><PackageSearch size={22} /></Link>
          <Link href="/cart" prefetch={false} className="relative p-2" aria-label="কার্ট">
            <ShoppingCart size={22} />
            <CartCount />
          </Link>
        </div>
      </div>
      <nav className="hidden md:block border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-4 flex gap-6 h-11 items-center text-sm font-medium overflow-x-auto scrollbar-none">
          <Link href="/products" prefetch={false} className="hover:text-brand whitespace-nowrap">সব পণ্য</Link>
          {cats.slice(0, 10).map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="hover:text-brand whitespace-nowrap">{c.name}</Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
