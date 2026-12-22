import { SF_DEFAULTS, type Storefront } from "./storefront";
import { cacheLife, cacheTag } from "next/cache";
import { q } from "./db";

export type Settings = {
  store: {
    name: string;
    tagline: string;
    logo: string;
    favicon: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    facebook: string;
    instagram: string;
    youtube: string;
    tiktok: string;
    notice: string; // top announcement bar
    currency: string;
  };
  theme: {
    name: string; // "Qawmi iT"
    primary: string;
    accent: string;
    radius: number;
    productCardStyle: "classic" | "minimal";
    showSoldCount: boolean;
  };
  checkout: {
    requireEmail: boolean;
    showNote: boolean;
    minOrder: number;
    freeShippingOver: number; // 0 = disabled
    advanceForOutsideDhaka: number; // advance delivery charge, 0 = off
    orderSuccessMessage: string;
    captureIncomplete: boolean;
    duplicateWindowHours: number;
  };
  payments: {
    cod: boolean;
    bkash: { enabled: boolean; mode: "sandbox" | "live"; appKey: string; appSecret: string; username: string; password: string };
    nagad: { enabled: boolean; mode: "sandbox" | "live"; merchantId: string; publicKey: string; privateKey: string };
    sslcommerz: { enabled: boolean; mode: "sandbox" | "live"; storeId: string; storePass: string };
    manual: { enabled: boolean; bkashNumber: string; nagadNumber: string; rocketNumber: string; instructions: string };
  };
  couriers: {
    default: "" | "steadfast" | "pathao" | "redx";
    steadfast: { enabled: boolean; apiKey: string; secretKey: string };
    pathao: { enabled: boolean; mode: "sandbox" | "live"; clientId: string; clientSecret: string; username: string; password: string; storeId: string };
    redx: { enabled: boolean; mode: "sandbox" | "live"; token: string; pickupStoreId: string };
  };
  marketing: {
    fbPixelId: string;
    fbCapiToken: string;
    fbTestCode: string;
    gtmId: string;
    ga4Id: string;
    tiktokPixelId: string;
    googleVerification: string;
    fbDomainVerification: string;
    tawkId: string; // e.g. "64ab.../1h5abc"
    headScripts: string;
    liveChatScript: string;
  };
  sms: {
    enabled: boolean;
    provider: "bulksmsbd" | "custom";
    apiKey: string;
    senderId: string;
    customUrl: string; // use {phone} and {message}
    onOrderPlaced: boolean;
    onOrderConfirmed: boolean;
    onOrderShipped: boolean;
    templates: { placed: string; confirmed: string; shipped: string };
  };
  fraud: {
    enabled: boolean;
    blockOnHighRisk: boolean;
    minSuccessRate: number; // %
    maxOrdersPerPhonePerDay: number;
    maxOrdersPerIpPerDay: number;
    qtyLimitEnabled: boolean;
    qtyLimitNewUsers: boolean;
    qtyLimitOldUsers: boolean;
    maxQtyPerProduct: number;
  };
  discounts: {
    enabled: boolean;
    /** One rule per line: "minSubtotal | value | percent|fixed" */
    tiers: string;
  };
  popup: {
    enabled: boolean;
    title: string;
    text: string;
    image: string;
    link: string;
    delaySeconds: number;
  };
  seo: { title: string; description: string; keywords: string; ogImage: string };
  backend: {
    requireDistrict: boolean; // ask থানা & জেলা on checkout
    emailNotify: boolean; // email the store on every new order
    notifyEmail: string;
    autoInCourier: boolean; // set status "In courier" when sent to a courier
    staffSeeOwnOnly: boolean; // staff only see orders assigned to them
    autoAssign: boolean; // new orders are assigned round-robin to active staff
    defaultStatus: string; // status for new web orders
    customStatus: { custom1: string; custom2: string; custom3: string; custom4: string; custom5: string }; // own status names (empty = hidden)
    staffOrderView: boolean; // staff can open order details
    staffOrderEdit: boolean; // staff can change orders (status, info)
    deviceApproval: boolean; // staff/manager need the owner's OK to log in from a new device
  };
  autocall: {
    enabled: boolean;
    onOrder: boolean; // call right after an order is placed
    fakeOrderCheck: boolean; // hold COD orders until the customer presses 1
    serviceNumber: string; // press 2 connects here
    confirmStatus: string; // status when the customer presses 1
    buttonMode: "1and2" | "1only";
    storeName: string;
    callUrl: string; // provider API, placeholders {phone} {order} {total} {store} {callback}
    secret: string; // shared secret for the provider callback
    welcomeText: string; // voice message read to the customer, {name} {order} {total} {store}
    serviceText: string; // voice message before connecting to customer service
    smsOnConfirm: boolean; // send an SMS when the customer presses 1
    smsText: string;
  };
  integrations: { webhookUrl: string; webhookSecret: string; webhookEvents: string };
  /** Storefront Builder options (see lib/storefront.ts). */
  sf: Storefront;
  /** Print templates: the default invoice/sticker/voucher and per-template customisation. */
  print: { invoice: string; sticker: string; voucher: string; custom: Record<string, Record<string, unknown>> };
  /** VAT & Tax (Accounting): Mushak 6.3 invoices and the 9.1 return. */
  vat: { enabled: boolean; rate: number; inclusive: boolean; bin: string; company: string; address: string; deliveryVat: boolean };
  /** Merchant-panel logins used only to read a phone's delivery history (courier report). */
  courierCheck: {
    enabled: boolean;
    autoOnOrder: boolean;
    cacheHours: number;
    bdcourierKey: string;
    smartposKey: string;
    steadfastEmail: string;
    steadfastPassword: string;
    pathaoUser: string;
    pathaoPassword: string;
    redxPhone: string;
    redxPassword: string;
  };
};

export const DEFAULT_SETTINGS: Settings = {
  store: {
    name: "My Shop",
    tagline: "সেরা পণ্য, সেরা দামে",
    logo: "",
    favicon: "",
    phone: "01XXXXXXXXX",
    whatsapp: "",
    email: "",
    address: "Dhaka, Bangladesh",
    facebook: "",
    instagram: "",
    youtube: "",
    tiktok: "",
    notice: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি",
    currency: "BDT",
  },
  theme: { name: "Qawmi iT", primary: "#0f766e", accent: "#f59e0b", radius: 12, productCardStyle: "classic", showSoldCount: true },
  checkout: {
    requireEmail: false,
    showNote: true,
    minOrder: 0,
    freeShippingOver: 0,
    advanceForOutsideDhaka: 0,
    orderSuccessMessage: "আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে। আমাদের প্রতিনিধি শীঘ্রই কল করবেন।",
    captureIncomplete: true,
    duplicateWindowHours: 24,
  },
  payments: {
    cod: true,
    bkash: { enabled: false, mode: "sandbox", appKey: "", appSecret: "", username: "", password: "" },
    nagad: { enabled: false, mode: "sandbox", merchantId: "", publicKey: "", privateKey: "" },
    sslcommerz: { enabled: false, mode: "sandbox", storeId: "", storePass: "" },
    manual: { enabled: false, bkashNumber: "", nagadNumber: "", rocketNumber: "", instructions: "Send Money করে TrxID দিন" },
  },
  couriers: {
    default: "",
    steadfast: { enabled: false, apiKey: "", secretKey: "" },
    pathao: { enabled: false, mode: "sandbox", clientId: "", clientSecret: "", username: "", password: "", storeId: "" },
    redx: { enabled: false, mode: "sandbox", token: "", pickupStoreId: "" },
  },
  marketing: { fbPixelId: "", fbCapiToken: "", fbTestCode: "", gtmId: "", ga4Id: "", tiktokPixelId: "", googleVerification: "", fbDomainVerification: "", tawkId: "", headScripts: "", liveChatScript: "" },
  sms: {
    enabled: false,
    provider: "bulksmsbd",
    apiKey: "",
    senderId: "",
    customUrl: "",
    onOrderPlaced: true,
    onOrderConfirmed: true,
    onOrderShipped: true,
    templates: {
      placed: "প্রিয় {name}, আপনার অর্ডার #{order} গ্রহণ করা হয়েছে। মোট: {total} টাকা। ধন্যবাদ - {store}",
      confirmed: "আপনার অর্ডার #{order} কনফার্ম করা হয়েছে। - {store}",
      shipped: "আপনার অর্ডার #{order} কুরিয়ারে পাঠানো হয়েছে। ট্র্যাকিং: {tracking} - {store}",
    },
  },
  fraud: { enabled: true, blockOnHighRisk: false, minSuccessRate: 50, maxOrdersPerPhonePerDay: 5, maxOrdersPerIpPerDay: 10, qtyLimitEnabled: false, qtyLimitNewUsers: true, qtyLimitOldUsers: false, maxQtyPerProduct: 5 },
  discounts: { enabled: false, tiers: "2000 | 100 | fixed\n5000 | 5 | percent" },
  popup: { enabled: false, title: "", text: "", image: "", link: "", delaySeconds: 5 },
  seo: { title: "", description: "", keywords: "", ogImage: "" },
  backend: { requireDistrict: false, emailNotify: false, notifyEmail: "", autoInCourier: true, staffSeeOwnOnly: false, autoAssign: false, defaultStatus: "pending",
    customStatus: { custom1: "", custom2: "", custom3: "", custom4: "", custom5: "" }, staffOrderView: true, staffOrderEdit: true, deviceApproval: false },
  autocall: { enabled: false, onOrder: true, fakeOrderCheck: false, serviceNumber: "", confirmStatus: "confirmed", buttonMode: "1and2", storeName: "", callUrl: "", secret: "",
    welcomeText: "আসসালামু আলাইকুম। {store} থেকে আপনার {total} টাকার অর্ডারটি কনফার্ম করতে ১ চাপুন, আমাদের প্রতিনিধির সাথে কথা বলতে ২ চাপুন।",
    serviceText: "অনুগ্রহ করে অপেক্ষা করুন, আপনাকে আমাদের প্রতিনিধির সাথে সংযুক্ত করা হচ্ছে।",
    smsOnConfirm: false, smsText: "প্রিয় {name}, আপনার অর্ডার #{order} কনফার্ম হয়েছে। ধন্যবাদ, {store}" },
  integrations: { webhookUrl: "", webhookSecret: "", webhookEvents: "order.created,order.status" },
  sf: SF_DEFAULTS,
  print: { invoice: "classic", sticker: "st4", voucher: "v1", custom: {} },
  vat: { enabled: false, rate: 5, inclusive: true, bin: "", company: "", address: "", deliveryVat: false },
  courierCheck: { enabled: true, autoOnOrder: true, cacheHours: 24, bdcourierKey: "", smartposKey: "", steadfastEmail: "", steadfastPassword: "", pathaoUser: "", pathaoPassword: "", redxPhone: "", redxPassword: "" },
};

function deepMerge<T>(base: T, over: unknown): T {
  if (!over || typeof over !== "object" || Array.isArray(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = b && typeof b === "object" && !Array.isArray(b) ? deepMerge(b, v) : v;
  }
  return out as T;
}

/** Uncached, full settings including secrets. Server-only use. */
export async function loadSettings(): Promise<Settings> {
  const rows = await q<{ key: string; value: unknown }>("SELECT `key`, value FROM settings");
  const obj: Record<string, unknown> = {};
  for (const r of rows) obj[r.key] = typeof r.value === "string" ? JSON.parse(r.value) : r.value;
  return deepMerge(DEFAULT_SETTINGS, obj);
}

export type PublicSettings = Pick<Settings, "store" | "theme" | "checkout" | "popup" | "seo" | "discounts" | "sf"> & {
  requireDistrict: boolean;
  marketing: Pick<Settings["marketing"], "fbPixelId" | "gtmId" | "ga4Id" | "tiktokPixelId" | "googleVerification" | "fbDomainVerification" | "tawkId" | "headScripts" | "liveChatScript">;
  qtyLimit: number | null;
  payments: { cod: boolean; bkash: boolean; nagad: boolean; sslcommerz: boolean; manual: Settings["payments"]["manual"] };
};

/** Cached public settings for the storefront (no secrets). */
export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("max");
  cacheTag("settings");
  const s = await loadSettings();
  return {
    store: s.store,
    theme: s.theme,
    checkout: s.checkout,
    popup: s.popup,
    seo: s.seo,
    discounts: s.discounts,
    sf: s.sf,
    requireDistrict: s.backend.requireDistrict,
    qtyLimit: s.fraud.qtyLimitEnabled ? s.fraud.maxQtyPerProduct : null,
    marketing: {
      fbPixelId: s.marketing.fbPixelId,
      gtmId: s.marketing.gtmId,
      ga4Id: s.marketing.ga4Id,
      tiktokPixelId: s.marketing.tiktokPixelId,
      googleVerification: s.marketing.googleVerification,
      fbDomainVerification: s.marketing.fbDomainVerification,
      tawkId: s.marketing.tawkId,
      headScripts: s.marketing.headScripts,
      liveChatScript: s.marketing.liveChatScript,
    },
    payments: {
      cod: s.payments.cod,
      bkash: s.payments.bkash.enabled,
      nagad: s.payments.nagad.enabled,
      sslcommerz: s.payments.sslcommerz.enabled,
      manual: s.payments.manual,
    },
  };
}

export async function saveSettingsSection(key: keyof Settings, value: unknown) {
  await q(
    "INSERT INTO settings(`key`, value) VALUES ($1, $2) ON DUPLICATE KEY UPDATE value = VALUES(value)",
    [key, JSON.stringify(value)],
  );
}

export { tierDiscount } from "./format";
