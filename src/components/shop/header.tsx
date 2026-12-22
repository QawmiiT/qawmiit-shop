import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingCart, ShoppingBag, ShoppingBasket, Phone, Menu, PackageSearch, House, ChevronDown, LayoutGrid } from "lucide-react";
import { getCategories, getFooterPages } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { CartCount } from "./cart";
import { parseMenu } from "@/lib/menu";

export async function Header({ s }: { s: PublicSettings }) {
  const sf = sfReader(s.sf);
  const [allCats, pages] = await Promise.all([getCategories(), sf.bool("header", "pagesMenu") ? getFooterPages() : Promise.resolve([])]);
  const cats = allCats.filter((c) => !c.parent_id);
  const custom = parseMenu(sf.str("header", "menu"));
  const layout = sf.str("header", "layout");
  const number = sf.str("header", "number") || s.store.phone;
  const callLayout = sf.str("header", "callLayout");
  const CartIcon = { bag: ShoppingBag, basket: ShoppingBasket }[sf.str("header", "cartIcon")] ?? ShoppingCart;
  const style = { background: sf.str("header", "bg"), color: sf.str("header", "text") };

  const logo = (
    <Link href="/" className="flex items-center gap-2 shrink-0" aria-label={s.store.name}>
      {s.store.logo ? (
        <Image src={s.store.logo} alt={s.store.name} width={140} height={40} className="h-9 w-auto object-contain" loading="eager" />
      ) : (
        <span className="text-xl font-extrabold text-brand">{s.store.name}</span>
      )}
    </Link>
  );
  const search = (
    <form action="/search" className={`flex-1 hidden ${layout === "3" ? "" : "sm:flex"} ${layout === "4" ? "max-w-2xl" : "max-w-xl"} mx-auto`}>
      <label htmlFor="q" className="sr-only">পণ্য খুঁজুন</label>
      <input id="q" name="q" className={`input rounded-r-none text-slate-900 ${layout === "4" ? "py-2.5 border-2 border-r-0 border-brand" : ""}`} placeholder={layout === "4" ? "পণ্য, ক্যাটাগরি বা ব্র্যান্ড খুঁজুন" : "পণ্য খুঁজুন..."} />
      <button className="btn btn-brand rounded-l-none" aria-label="Search"><Search size={18} />{layout === "4" && <span className="hidden lg:inline">খুঁজুন</span>}</button>
    </form>
  );
  const call = sf.bool("header", "callButton") && number && (
    callLayout === "button" ? (
      <a href={`tel:${number}`} className="hidden lg:flex btn btn-brand py-2 text-sm"><Phone size={16} /> কল করুন</a>
    ) : callLayout === "icon" ? (
      <a href={`tel:${number}`} className="hidden md:flex p-2" aria-label="Call"><Phone size={22} /></a>
    ) : (
      <a href={`tel:${number}`} className="hidden lg:flex items-center gap-2 text-sm font-semibold"><Phone size={18} className="text-brand" /> {number}</a>
    )
  );
  const menu = (
    <details className="md:hidden relative">
      <summary className="list-none p-2 -ml-2 cursor-pointer" aria-label="মেনু"><Menu size={22} /></summary>
      <nav className="absolute left-0 top-11 w-64 max-h-[75vh] overflow-y-auto card p-2 shadow-lg text-slate-900">
        {custom ? custom.map((m) => (
          <div key={m.label + m.href}>
            <Link href={m.href} prefetch={false} className="block px-3 py-2 rounded hover:bg-slate-50 font-medium">{m.label}</Link>
            {m.children.map((c) => <Link key={c.label + c.href} href={c.href} prefetch={false} className="block pl-7 pr-3 py-1.5 rounded text-sm text-slate-600 hover:bg-slate-50">{c.label}</Link>)}
          </div>
        )) : cats.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="block px-3 py-2 rounded hover:bg-slate-50">{c.name}</Link>
        ))}
        {pages.map((p) => (
          <Link key={p.slug} href={`/page/${p.slug}`} prefetch={false} className="block px-3 py-2 rounded hover:bg-slate-50">{p.title}</Link>
        ))}
        <Link href="/track" className="block px-3 py-2 rounded hover:bg-slate-50">অর্ডার ট্র্যাক</Link>
      </nav>
    </details>
  );
  const icons = (
    <div className="ml-auto flex items-center gap-1 sm:gap-3">
      <Link href="/search" prefetch={false} className={`${layout === "3" ? "" : "sm:hidden"} p-2`} aria-label="Search"><Search size={22} /></Link>
      {call}
      <Link href="/track" prefetch={false} className="hidden md:flex p-2" aria-label="অর্ডার ট্র্যাক"><PackageSearch size={22} /></Link>
      <Link href="/cart" prefetch={false} className="relative p-2" aria-label="কার্ট"><CartIcon size={22} /><CartCount /></Link>
    </div>
  );

  return (
    <header className="border-b border-slate-200 sticky top-0 z-40 print:hidden" style={style}>
      {layout === "4" ? (
        <div className="bg-brand text-white text-xs sm:text-sm">
          <div className="mx-auto max-w-7xl px-3 sm:px-4 py-1.5 flex items-center gap-3">
            <span className="flex-1 truncate">{sf.bool("header", "topBar") ? s.store.notice : ""}</span>
            <Link href="/track" prefetch={false} className="hidden sm:flex items-center gap-1 whitespace-nowrap"><PackageSearch size={14} /> অর্ডার ট্র্যাক করুন</Link>
            {number && <a href={`tel:${number}`} className="flex items-center gap-1 whitespace-nowrap"><Phone size={14} /> {number}</a>}
          </div>
        </div>
      ) : sf.bool("header", "topBar") && s.store.notice && (
        <div className="bg-brand text-white text-center text-xs sm:text-sm py-1.5 px-3">{s.store.notice}</div>
      )}
      {layout === "2" ? (
        <div className="mx-auto max-w-7xl px-3 sm:px-4 h-16 grid grid-cols-3 items-center">
          <div className="flex items-center gap-2">{menu}{search}</div>
          <div className="justify-self-center">{logo}</div>
          {icons}
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-3 sm:px-4 h-16 flex items-center gap-3">
          {menu}
          {logo}
          {search}
          {icons}
        </div>
      )}
      <nav className="hidden md:block border-t border-slate-100">
        <div className={`mx-auto max-w-7xl px-4 flex gap-6 h-11 items-center text-sm font-medium ${custom || layout === "4" ? "" : "overflow-x-auto scrollbar-none"}`}>
          {layout === "4" && (
            <div className="relative group h-full flex items-center">
              <span className="btn btn-brand py-1.5 text-sm cursor-default"><LayoutGrid size={16} /> সব ক্যাটাগরি</span>
              <div className="absolute left-0 top-full z-50 hidden group-hover:block group-focus-within:block w-64 max-h-[70vh] overflow-y-auto card p-2 shadow-lg text-slate-900 font-normal">
                {cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="block px-3 py-1.5 rounded hover:bg-slate-50 hover:text-brand">{c.name}</Link>)}
              </div>
            </div>
          )}
          {sf.bool("header", "homeButton") && <Link href="/" className="hover:text-brand whitespace-nowrap flex items-center gap-1"><House size={15} /> হোম</Link>}
          {custom ? custom.map((m) => m.children.length ? (
            <div key={m.label + m.href} className="relative group h-full flex items-center">
              <Link href={m.href} prefetch={false} className="hover:text-brand whitespace-nowrap flex items-center gap-1">{m.label} <ChevronDown size={14} /></Link>
              <div className="absolute left-0 top-full z-50 hidden group-hover:block group-focus-within:block min-w-52 card p-2 shadow-lg text-slate-900 font-normal">
                {m.children.map((c) => <Link key={c.label + c.href} href={c.href} prefetch={false} className="block px-3 py-1.5 rounded hover:bg-slate-50 hover:text-brand whitespace-nowrap">{c.label}</Link>)}
              </div>
            </div>
          ) : (
            <Link key={m.label + m.href} href={m.href} prefetch={false} className="hover:text-brand whitespace-nowrap">{m.label}</Link>
          )) : (
            <>
              <Link href="/products" prefetch={false} className="hover:text-brand whitespace-nowrap">সব পণ্য</Link>
              {cats.slice(0, 10).map((c) => (
                <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="hover:text-brand whitespace-nowrap">{c.name}</Link>
              ))}
            </>
          )}
          {pages.slice(0, 4).map((p) => (
            <Link key={p.slug} href={`/page/${p.slug}`} prefetch={false} className="hover:text-brand whitespace-nowrap">{p.title}</Link>
          ))}
        </div>
      </nav>
    </header>
  );
}

