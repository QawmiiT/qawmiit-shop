/**
 * Home page blocks (Site › Home page builder). Stored as JSON text in sf.home.blocks.
 * When empty, the old "Section Serialization" settings are turned into blocks, so old stores look the same.
 */

export type RailSource = "latest" | "featured" | "bestsellers" | "hot" | "special" | "category" | "sale";
export type HomeBlock =
  | { id: string; type: "slider"; full?: boolean; hidden?: boolean }
  | { id: string; type: "iconbox"; items: { icon: string; title: string; desc: string }[]; hidden?: boolean }
  | { id: string; type: "categories"; title: string; layout: "slider-round" | "slider-square" | "grid-round" | "grid-square"; hidden?: boolean }
  | { id: string; type: "products"; title: string; subtitle?: string; source: RailSource; category?: string; limit: number; layout: "grid" | "slider"; hidden?: boolean }
  | { id: string; type: "flash"; hidden?: boolean }
  | { id: string; type: "promo"; hidden?: boolean }
  | { id: string; type: "banner"; image: string; link?: string; alt?: string; image2?: string; link2?: string; hidden?: boolean }
  | { id: string; type: "text"; title?: string; body: string; image?: string; hidden?: boolean }
  | { id: string; type: "brands"; title: string; hidden?: boolean }
  | { id: string; type: "blog"; title: string; hidden?: boolean }
  | { id: string; type: "reviews"; title: string; subtitle?: string; hidden?: boolean }
  | { id: string; type: "newsletter"; title: string; text?: string; hidden?: boolean };

export type HomeBlockType = HomeBlock["type"];

export const BLOCK_LABEL: Record<HomeBlockType, string> = {
  slider: "স্লাইডার (Hero banners)",
  iconbox: "সুবিধার বক্স (ডেলিভারি, COD…)",
  categories: "ক্যাটাগরি",
  products: "প্রোডাক্টের সারি",
  flash: "ফ্ল্যাশ সেল + কাউন্টডাউন",
  promo: "প্রোমো ব্যানার (Banners পেজের)",
  banner: "ছবি ব্যানার (১ বা ২টা)",
  text: "লেখা / ছবি সহ সেকশন",
  brands: "ব্র্যান্ড",
  blog: "ব্লগ",
  reviews: "ক্রেতারা যা বলছেন (রিভিউ)",
  newsletter: "নিউজলেটার সাইন-আপ",
};

export const SOURCE_LABEL: Record<RailSource, string> = {
  latest: "নতুন পণ্য", featured: "বিশেষ (Featured)", bestsellers: "সর্বাধিক বিক্রিত", hot: "হট ডিল", special: "স্পেশাল ডিল", sale: "ছাড়ের পণ্য", category: "একটা ক্যাটাগরি থেকে",
};

const rid = () => Math.random().toString(36).slice(2, 9);

export function newBlock(type: HomeBlockType): HomeBlock {
  const id = rid();
  switch (type) {
    case "slider": return { id, type, full: false };
    case "iconbox": return { id, type, items: [
      { icon: "truck", title: "সারা দেশে ডেলিভারি", desc: "ঘরে বসে অর্ডার করুন" },
      { icon: "cash", title: "ক্যাশ অন ডেলিভারি", desc: "পণ্য হাতে পেয়ে টাকা দিন" },
      { icon: "return", title: "সহজ রিটার্ন", desc: "৭ দিনের মধ্যে" },
      { icon: "phone", title: "সাহায্য লাগবে?", desc: "কল বা মেসেজ করুন" },
    ] };
    case "categories": return { id, type, title: "ক্যাটাগরি অনুযায়ী কিনুন", layout: "slider-round" };
    case "products": return { id, type, title: "নতুন এসেছে", subtitle: "", source: "latest", limit: 10, layout: "grid" };
    case "banner": return { id, type, image: "", link: "/products" };
    case "text": return { id, type, title: "", body: "" };
    case "brands": return { id, type, title: "ব্র্যান্ড" };
    case "blog": return { id, type, title: "ব্লগ" };
    case "reviews": return { id, type, title: "ক্রেতারা যা বলছেন", subtitle: "আমাদের ক্রেতাদের রিভিউ" };
    case "newsletter": return { id, type, title: "নতুন অফার সবার আগে জানুন", text: "শুধু অফার আর নতুন পণ্যের খবর।" };
    default: return { id, type } as HomeBlock;
  }
}

type Reader = { str: (t: string, k: string) => string; bool: (t: string, k: string) => boolean; num: (t: string, k: string) => number };

export function parseBlocks(json: string): HomeBlock[] | null {
  if (!json.trim()) return null;
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as HomeBlock[]) : null;
  } catch {
    return null;
  }
}

/** Blocks for the home page: saved ones, or the legacy section order turned into blocks. */
export function homeBlocks(sf: Reader): HomeBlock[] {
  const saved = parseBlocks(sf.str("home", "blocks"));
  if (saved) return saved;
  const H = (k: string) => sf.str("home", k);
  const limit = sf.num("home", "productsLimit") || 10;
  const out: HomeBlock[] = [];
  const rail = (key: string, title: string, source: RailSource): HomeBlock => ({ id: key, type: "products", title, source, limit: 10, layout: "grid" });
  for (const k of H("order").split(",").map((x) => x.trim()).filter(Boolean)) {
    if (k === "slider") out.push({ id: k, type: "slider", full: sf.bool("home", "sliderFullHeight") });
    else if (k === "features" && sf.bool("home", "features"))
      out.push({ id: k, type: "iconbox", items: [["truck", "f1"], ["shield", "f2"], ["return", "f3"]].filter(([, f]) => H(`${f}Title`)).map(([icon, f]) => ({ icon, title: H(`${f}Title`), desc: H(`${f}Desc`) })) });
    else if (k === "categories") out.push({ id: k, type: "categories", title: H("catTitle") || "ক্যাটাগরি", layout: (H("catLayout") || "slider-round") as "slider-round" });
    else if (k === "flash") out.push({ id: k, type: "flash" });
    else if (k === "offers") out.push({ id: k, type: "promo" });
    else if (k === "hot") out.push(rail(k, "🔥 হট ডিল", "hot"));
    else if (k === "special") out.push(rail(k, "✨ স্পেশাল ডিল", "special"));
    else if (k === "featured") out.push(rail(k, "বিশেষ পণ্য", "featured"));
    else if (k === "bestsellers") out.push(rail(k, "সর্বাধিক বিক্রিত", "bestsellers"));
    else if (k === "latest") out.push(rail(k, "নতুন পণ্য", "latest"));
    else if (k === "bycategory") {
      const slugs = H("byCategorySlugs").split(",").map((x) => x.trim()).filter(Boolean);
      if (slugs.length) slugs.forEach((slug) => out.push({ id: `cat-${slug}`, type: "products", title: "", source: "category", category: slug, limit, layout: "grid" }));
      else out.push({ id: "cat-auto", type: "products", title: "", source: "category", category: "", limit, layout: "grid" });
    } else if (k === "custom" && (H("customTitle") || H("customHtml") || H("customImage"))) out.push({ id: k, type: "text", title: H("customTitle"), body: H("customHtml"), image: H("customImage") });
    else if (k === "brands") out.push({ id: k, type: "brands", title: H("brandsTitle") || "ব্র্যান্ড" });
    else if (k === "blog") out.push({ id: k, type: "blog", title: H("blogTitle") || "ব্লগ" });
  }
  return out;
}
