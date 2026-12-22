import type { HomeBlock } from "./home-blocks";

/**
 * Ready-made looks for Site › Themes. Applying one changes only colours, fonts, shapes, header style
 * and (optionally) the home page sections. Products, prices, menu, banners and settings stay.
 */
export type ThemePreset = {
  key: string;
  name: string;
  for: string;
  colors: { primary: string; accent: string; text: string; bg: string; cardBg: string };
  font: string; // body font key (src/app/fonts.ts)
  headingFont: string;
  corners: "square" | "soft" | "round";
  header: { layout: string; bg: string; text: string };
  home: HomeBlock[];
};

let seq = 0;
const b = <T extends HomeBlock["type"]>(type: T, extra: Omit<Extract<HomeBlock, { type: T }>, "id" | "type">) => ({ id: `t${++seq}`, type, ...extra }) as HomeBlock;
const promises = b("iconbox", { items: [
  { icon: "cash", title: "ক্যাশ অন ডেলিভারি", desc: "পণ্য হাতে পেয়ে টাকা দিন" },
  { icon: "truck", title: "সারা দেশে ডেলিভারি", desc: "ঘরে বসে অর্ডার করুন" },
  { icon: "track", title: "অর্ডার ট্র্যাক করুন", desc: "অর্ডার নম্বর দিয়ে খোঁজ নিন" },
  { icon: "phone", title: "সাহায্য লাগবে?", desc: "কল বা মেসেজ করুন" },
] });

export const THEMES: ThemePreset[] = [
  {
    key: "classic", name: "Qawmi Classic", for: "যেকোনো দোকান: টিল রং, পরিষ্কার কার্ড, সহজ হেডার",
    colors: { primary: "#0f766e", accent: "#f59e0b", text: "#0f172a", bg: "#f8fafc", cardBg: "#ffffff" },
    font: "siliguri", headingFont: "same", corners: "soft", header: { layout: "1", bg: "#ffffff", text: "#0f172a" },
    home: [b("slider", {}), promises, b("categories", { title: "ক্যাটাগরি", layout: "slider-round" }), b("flash", {}), b("products", { title: "🔥 হট ডিল", source: "hot", limit: 10, layout: "grid" }), b("products", { title: "নতুন পণ্য", source: "latest", limit: 10, layout: "grid" }), b("products", { title: "সর্বাধিক বিক্রিত", source: "bestsellers", limit: 10, layout: "grid" }), b("blog", { title: "ব্লগ" })],
  },
  {
    key: "bazar", name: "Bazar Green", for: "বড় ক্যাটালগের দোকান: বড় সার্চ, সব ক্যাটাগরি বাটন, অফার সারি, রিভিউ",
    colors: { primary: "#1f5e3b", accent: "#f2b705", text: "#111827", bg: "#ffffff", cardBg: "#ffffff" },
    font: "anek", headingFont: "same", corners: "soft", header: { layout: "4", bg: "#ffffff", text: "#111827" },
    home: [b("slider", {}), b("categories", { title: "ক্যাটাগরি অনুযায়ী কিনুন", layout: "slider-round" }), b("products", { title: "হট ডিল", subtitle: "এখন ছাড়ে পাওয়া যাচ্ছে", source: "hot", limit: 10, layout: "slider" }), b("products", { title: "নতুন এসেছে", subtitle: "দোকানে সবশেষে যোগ হওয়া পণ্য", source: "latest", limit: 10, layout: "grid" }), b("products", { title: "বাছাই করা পণ্য", source: "featured", limit: 10, layout: "grid" }), b("blog", { title: "ব্লগ" }), b("reviews", { title: "ক্রেতারা যা বলছেন", subtitle: "এই দোকান থেকে কেনা ক্রেতাদের রিভিউ" }), b("newsletter", { title: "নতুন অফার সবার আগে জানুন", text: "মাঝে মাঝে, শুধু অফার আর নতুন পণ্যের খবর।" }), promises],
  },
  {
    key: "noir", name: "Fashion Noir", for: "পোশাক ও ফ্যাশন: কালো-সাদা, চারকোনা, মাঝখানে লোগো, বড় ছবি",
    colors: { primary: "#111111", accent: "#c8a165", text: "#111111", bg: "#ffffff", cardBg: "#ffffff" },
    font: "siliguri", headingFont: "oswald", corners: "square", header: { layout: "2", bg: "#111111", text: "#ffffff" },
    home: [b("slider", { full: true }), b("categories", { title: "শপ বাই ক্যাটাগরি", layout: "grid-square" }), b("products", { title: "NEW ARRIVALS", source: "latest", limit: 10, layout: "slider" }), b("products", { title: "BEST SELLERS", source: "bestsellers", limit: 10, layout: "grid" }), b("promo", {}), b("products", { title: "ON SALE", source: "sale", limit: 10, layout: "slider" }), b("newsletter", { title: "নতুন কালেকশনের খবর পান", text: "" })],
  },
  {
    key: "grocery", name: "Fresh Grocery", for: "খাবার ও মুদি: কমলা রং, ক্রিম ব্যাকগ্রাউন্ড, গোল কোনা, ক্যাটাগরি অনুযায়ী সারি",
    colors: { primary: "#ea580c", accent: "#16a34a", text: "#292524", bg: "#fffbeb", cardBg: "#ffffff" },
    font: "baloo", headingFont: "same", corners: "round", header: { layout: "4", bg: "#ffffff", text: "#292524" },
    home: [b("slider", {}), b("categories", { title: "কী খুঁজছেন?", layout: "grid-round" }), b("flash", {}), b("products", { title: "", source: "category", category: "", limit: 10, layout: "slider" }), b("products", { title: "সবচেয়ে বেশি বিক্রি", source: "bestsellers", limit: 10, layout: "grid" }), promises],
  },
  {
    key: "glow", name: "Beauty Glow", for: "কসমেটিকস ও স্কিনকেয়ার: গোলাপি রং, নরম ব্যাকগ্রাউন্ড, সেরিফ হেডিং",
    colors: { primary: "#db2777", accent: "#f59e0b", text: "#3f1d2e", bg: "#fff5f8", cardBg: "#ffffff" },
    font: "siliguri", headingFont: "playfair", corners: "round", header: { layout: "1", bg: "#ffffff", text: "#3f1d2e" },
    home: [b("slider", {}), promises, b("products", { title: "অফারে আছে", source: "sale", limit: 10, layout: "slider" }), b("categories", { title: "ক্যাটাগরি", layout: "slider-round" }), b("brands", { title: "ব্র্যান্ড" }), b("products", { title: "নতুন পণ্য", source: "latest", limit: 10, layout: "grid" }), b("reviews", { title: "ক্রেতারা যা বলছেন" })],
  },
  {
    key: "gadget", name: "Gadget Blue", for: "ইলেকট্রনিক্স ও গ্যাজেট: নীল রং, ধূসর ব্যাকগ্রাউন্ড, স্পেসিফিক সারি",
    colors: { primary: "#2563eb", accent: "#f97316", text: "#0f172a", bg: "#f1f5f9", cardBg: "#ffffff" },
    font: "notosans", headingFont: "same", corners: "soft", header: { layout: "4", bg: "#0f172a", text: "#ffffff" },
    home: [b("slider", {}), b("categories", { title: "ক্যাটাগরি", layout: "slider-square" }), b("flash", {}), b("products", { title: "হট ডিল", source: "hot", limit: 10, layout: "slider" }), b("products", { title: "নতুন এসেছে", source: "latest", limit: 10, layout: "grid" }), b("brands", { title: "ব্র্যান্ড" }), promises],
  },
  {
    key: "nakshi", name: "Heritage Nakshi", for: "দেশি ও ঐতিহ্যবাহী পোশাক: মেরুন ও সোনালি, সেরিফ বাংলা হেডিং",
    colors: { primary: "#7f1d1d", accent: "#b45309", text: "#292524", bg: "#fefcf3", cardBg: "#ffffff" },
    font: "siliguri", headingFont: "tiro", corners: "soft", header: { layout: "2", bg: "#fefcf3", text: "#7f1d1d" },
    home: [b("slider", { full: true }), b("categories", { title: "আমাদের কালেকশন", layout: "grid-square" }), b("promo", {}), b("products", { title: "নতুন কালেকশন", source: "latest", limit: 10, layout: "slider" }), b("text", { title: "আমাদের গল্প", body: "হাতে তৈরি, যত্নে বোনা। দেশের কারিগরদের কাজ পৌঁছে দিচ্ছি আপনার দরজায়।" }), b("products", { title: "সবচেয়ে প্রিয়", source: "bestsellers", limit: 10, layout: "grid" }), b("newsletter", { title: "নতুন কালেকশনের খবর পান" })],
  },
  {
    key: "mono", name: "Minimal Mono", for: "অল্প পণ্যের ব্র্যান্ড: সাদা-কালো, অনেক ফাঁকা জায়গা, চারকোনা",
    colors: { primary: "#18181b", accent: "#e11d48", text: "#18181b", bg: "#fafafa", cardBg: "#ffffff" },
    font: "manrope", headingFont: "same", corners: "square", header: { layout: "3", bg: "#fafafa", text: "#18181b" },
    home: [b("slider", { full: true }), b("products", { title: "সব পণ্য", source: "latest", limit: 12, layout: "grid" }), b("text", { title: "", body: "" }), b("reviews", { title: "ক্রেতারা বলছেন" }), b("newsletter", { title: "আপডেট পেতে যোগ দিন" })],
  },
];

/** Colour sets for the Theme Style page's "Start from" row. */
export const PALETTES: { name: string; primary: string; accent: string; text: string; bg: string }[] = [
  { name: "Teal", primary: "#0f766e", accent: "#f59e0b", text: "#0f172a", bg: "#f8fafc" },
  { name: "Forest", primary: "#1f5e3b", accent: "#f2b705", text: "#111827", bg: "#ffffff" },
  { name: "Indigo", primary: "#4f46e5", accent: "#f59e0b", text: "#1e1b4b", bg: "#f8fafc" },
  { name: "Rose", primary: "#e11d48", accent: "#0ea5e9", text: "#1f2937", bg: "#fff7f8" },
  { name: "Midnight", primary: "#0f172a", accent: "#22d3ee", text: "#0f172a", bg: "#f1f5f9" },
  { name: "Orange", primary: "#ea580c", accent: "#16a34a", text: "#292524", bg: "#fffbeb" },
  { name: "Maroon", primary: "#7f1d1d", accent: "#b45309", text: "#292524", bg: "#fefcf3" },
  { name: "Mono", primary: "#18181b", accent: "#e11d48", text: "#18181b", bg: "#fafafa" },
  { name: "Blue", primary: "#2563eb", accent: "#f97316", text: "#0f172a", bg: "#f1f5f9" },
  { name: "Pink", primary: "#db2777", accent: "#f59e0b", text: "#3f1d2e", bg: "#fff5f8" },
];
