/**
 * Storefront Builder: every option the shop theme reads, grouped by the builder's tabs.
 * The schema drives the admin form, the saved defaults and the types, so a new option is one line here.
 */

type Opt = [value: string, label: string];
type Field = (
  | { k: string; label: string; t: "bool"; d: boolean; hint?: string }
  | { k: string; label: string; t: "text" | "textarea" | "color" | "image" | "html"; d: string; hint?: string; ph?: string }
  | { k: string; label: string; t: "number"; d: number; hint?: string }
  | { k: string; label: string; t: "select"; d: string; o: Opt[]; hint?: string }
) & { /** kept and saved, but edited on its own builder page instead of this form */ hide?: boolean };
type Group = { title: string; fields: Field[] };
export type SfTab = { key: string; label: string; icon: string; groups: Group[] };

const devices = (k: string, label: string, d: [number, number, number]): Field[] => [
  { k: `${k}Desktop`, label: `${label} (Desktop)`, t: "number", d: d[0] },
  { k: `${k}Tablet`, label: `${label} (Tablet)`, t: "number", d: d[1] },
  { k: `${k}Mobile`, label: `${label} (Mobile)`, t: "number", d: d[2] },
];
export const FONTS: Opt[] = [
  ["system", "System (সবচেয়ে দ্রুত)"], ["siliguri", "Hind Siliguri (বাংলা)"], ["anek", "Anek Bangla (বাংলা)"], ["notosans", "Noto Sans Bengali (বাংলা)"], ["baloo", "Baloo Da 2 (বাংলা)"],
  ["tiro", "Tiro Bangla (বাংলা, সেরিফ)"], ["notoserif", "Noto Serif Bengali (বাংলা, সেরিফ)"], ["mina", "Mina (বাংলা)"], ["atma", "Atma (বাংলা, মজার)"], ["galada", "Galada (বাংলা, ডিসপ্লে)"],
  ["poppins", "Poppins"], ["inter", "Inter"], ["roboto", "Roboto"], ["montserrat", "Montserrat"], ["opensans", "Open Sans"], ["lato", "Lato"], ["dmsans", "DM Sans"], ["manrope", "Manrope"],
  ["playfair", "Playfair Display (সেরিফ)"], ["oswald", "Oswald (কনডেন্সড)"],
];
const RATIO: Opt[] = [["1/1", "Square (1:1)"], ["4/3", "Landscape (4:3)"], ["3/2", "Landscape (3:2)"], ["16/9", "Widescreen (16:9)"], ["3/4", "Portrait (3:4)"], ["2/3", "Portrait (2:3)"], ["9/16", "Tall (9:16)"]];

export const SF_TABS: SfTab[] = [
  {
    key: "basic", label: "Basic", icon: "SlidersHorizontal",
    groups: [
      {
        title: "Others Settings",
        fields: [
          { k: "comingSoon", label: "Coming Soon (সাইট বন্ধ রাখুন)", t: "bool", d: false, hint: "চালু থাকলে কাস্টমার শুধু Coming Soon পেজ দেখবে; অ্যাডমিন সব দেখতে পারবে।" },
          { k: "comingSoonText", label: "Coming Soon লেখা", t: "text", d: "আমাদের নতুন ওয়েবসাইট খুব শিগগিরই আসছে!" },
          { k: "cartSidebar", label: "Cart Sidebar (কার্টে যোগ করলে পাশে কার্ট খুলবে)", t: "bool", d: true },
          { k: "breadcrumbs", label: "Breadcrumbs", t: "bool", d: true },
          { k: "bottomNav", label: "Bottom Navigation (Mobile)", t: "bool", d: true },
          { k: "backToTop", label: "Bottom to Top Scroll", t: "bool", d: true },
        ],
      },
      {
        title: "থিম",
        fields: [
          { k: "font", label: "Font Style", t: "select", d: "system", o: FONTS },
          { k: "orderPrefix", label: "Order Prefix (যেমন RX-)", t: "text", d: "" },
          { k: "ogImage", label: "Facebook Share Image (Open Graph) হোমপেজ", t: "image", d: "" },
          { k: "supportNumber", label: "Number for support (ফুটারে দেখাবে)", t: "text", d: "" },
          { k: "walletNumber", label: "Payment Wallet Number", t: "text", d: "" },
        ],
      },
    ],
  },
  {
    key: "home", label: "Home Page", icon: "House",
    groups: [
      {
        title: "Section Serialization",
        fields: [
          { k: "order", label: "সেকশনের ক্রম (কমা দিয়ে)", t: "text", d: "slider,features,categories,flash,hot,special,offers,featured,latest,bestsellers,bycategory,custom,brands,blog", hint: "slider, features, categories, flash, hot (হট ডিল), special (স্পেশাল ডিল), offers, featured, latest, bestsellers, bycategory, custom, brands, blog — যেটা লিখবেন না সেটা দেখাবে না।" },
          { k: "sliderFullHeight", label: "Hero Slider Full Height", t: "bool", d: false },
          { k: "blocks", label: "Home blocks", t: "textarea", d: "", hide: true },
        ],
      },
      {
        title: "Features List",
        fields: [
          { k: "features", label: "Features List চালু", t: "bool", d: true },
          { k: "f1Title", label: "১ম টাইটেল", t: "text", d: "সারা দেশে ডেলিভারি" },
          { k: "f1Desc", label: "১ম বিবরণ", t: "text", d: "ক্যাশ অন ডেলিভারি" },
          { k: "f2Title", label: "২য় টাইটেল", t: "text", d: "১০০% অরিজিনাল" },
          { k: "f2Desc", label: "২য় বিবরণ", t: "text", d: "দেখে বুঝে নিন" },
          { k: "f3Title", label: "৩য় টাইটেল", t: "text", d: "সহজ রিটার্ন" },
          { k: "f3Desc", label: "৩য় বিবরণ", t: "text", d: "৭ দিনের মধ্যে" },
        ],
      },
      {
        title: "Category Slider",
        fields: [
          { k: "catTitle", label: "টাইটেল", t: "text", d: "ক্যাটাগরি" },
          { k: "catLayout", label: "Layout", t: "select", d: "slider-round", o: [["slider-square", "Slider Square"], ["slider-round", "Slider Round"], ["grid-square", "Grid Square"], ["grid-round", "Grid Round"]] },
          { k: "catAlign", label: "Text Alignment", t: "select", d: "center", o: [["center", "Center"], ["left", "Left"], ["right", "Right"]] },
        ],
      },
      {
        title: "Products By Category",
        fields: [
          { k: "byCategorySlugs", label: "ক্যাটাগরি স্লাগ (কমা দিয়ে)", t: "text", d: "", hint: "খালি থাকলে প্রথম ৩টি ক্যাটাগরি দেখাবে" },
          { k: "productsLimit", label: "Products Limit", t: "number", d: 10 },
        ],
      },
      {
        title: "Custom Section",
        fields: [
          { k: "customTitle", label: "Title", t: "text", d: "" },
          { k: "customImage", label: "Section Image", t: "image", d: "" },
          { k: "customHtml", label: "Description", t: "html", d: "" },
        ],
      },
      {
        title: "Brands List",
        fields: [
          { k: "brandsTitle", label: "Brands Title", t: "text", d: "ব্র্যান্ড" },
          { k: "blogTitle", label: "Blog List Title", t: "text", d: "ব্লগ" },
        ],
      },
      {
        title: "Sticky Contact Bar",
        fields: [
          { k: "landingHome", label: "হোমপেজে ল্যান্ডিং পেজ (স্লাগ)", t: "text", d: "", hint: "ল্যান্ডিং পেজ লিস্ট থেকে Set as Home চাপুন। খালি = সাধারণ হোমপেজ।" },
          { k: "contactBar", label: "Sticky Contact Bar চালু", t: "bool", d: true },
          { k: "contactBarOpen", label: "By default Open", t: "bool", d: false },
          { k: "contactWhatsapp", label: "WhatsApp Number", t: "text", d: "" },
          { k: "contactMessenger", label: "Facebook UserName (Messenger)", t: "text", d: "" },
          { k: "contactPhone", label: "Mobile Number", t: "text", d: "" },
        ],
      },
    ],
  },
  {
    key: "header", label: "Header", icon: "PanelTop",
    groups: [
      {
        title: "Others Settings",
        fields: [
          { k: "menu", label: "Main Menu (কাস্টম মেনু)", t: "textarea", d: "", hint: "প্রতি লাইনে: নাম | লিংক। সাব-মেনুর লাইনের শুরুতে - দিন। যেমন: Shirt | /category/shirt তারপর - Denim Shirt | /category/denim-shirt। খালি রাখলে ক্যাটাগরি দেখাবে।" },
          { k: "homeButton", label: "Home Button", t: "bool", d: false },
          { k: "topBar", label: "Top Bar (নোটিশ বার)", t: "bool", d: true },
          { k: "pagesMenu", label: "Related Pages Menu", t: "bool", d: true },
          { k: "bg", label: "Header BG Color", t: "color", d: "#ffffff" },
          { k: "text", label: "Header Text Color", t: "color", d: "#0f172a" },
          { k: "layout", label: "Header Layout", t: "select", d: "1", o: [["1", "Layout 1: লোগো বামে, সার্চ মাঝে"], ["2", "Layout 2: লোগো মাঝে"], ["3", "Layout 3: কমপ্যাক্ট (সার্চ আইকন)"], ["4", "Layout 4: বড় সার্চ + সব ক্যাটাগরি বাটন + টপ বার"]] },
          { k: "cartIcon", label: "Cart Icon", t: "select", d: "cart", o: [["cart", "Cart"], ["bag", "Bag"], ["basket", "Basket"]] },
          { k: "callButton", label: "Call Button", t: "bool", d: true },
          { k: "callLayout", label: "Call Button Layout", t: "select", d: "text", o: [["text", "নম্বর সহ"], ["icon", "শুধু আইকন"], ["button", "বাটন"]] },
          { k: "number", label: "Header Number", t: "text", d: "" },
        ],
      },
    ],
  },
  {
    key: "footer", label: "Footer", icon: "PanelBottom",
    groups: [
      {
        title: "Footer",
        fields: [
          { k: "bg", label: "Footer BG Color", t: "color", d: "#0f172a" },
          { k: "text", label: "Footer Text Color", t: "color", d: "#cbd5e1" },
          { k: "style", label: "Footer Style", t: "select", d: "4col", o: [["4col", "৪ কলাম"], ["3col", "৩ কলাম"], ["center", "মাঝখানে"]] },
          { k: "logo", label: "Footer Logo (200/70)", t: "image", d: "" },
          { k: "paymentLogoShow", label: "Payment Method Logo Show", t: "bool", d: true },
          { k: "paymentLogo", label: "Payment Logo (ছবি দিলে এটাই দেখাবে)", t: "image", d: "" },
          { k: "onlyCopyright", label: "Only Copyright Area", t: "bool", d: false },
          { k: "copyright", label: "Copyright Content", t: "html", d: "" },
        ],
      },
      {
        title: "Social Links",
        fields: [
          { k: "facebook", label: "Facebook Link", t: "text", d: "" },
          { k: "youtube", label: "Youtube Link", t: "text", d: "" },
          { k: "twitter", label: "Twitter Link", t: "text", d: "" },
          { k: "linkedin", label: "Linkedin Link", t: "text", d: "" },
          { k: "whatsapp", label: "WhatsApp Link", t: "text", d: "" },
          { k: "instagram", label: "Instagram Link", t: "text", d: "" },
          { k: "tiktok", label: "Tiktok Link", t: "text", d: "" },
        ],
      },
    ],
  },
  {
    key: "list", label: "Products", icon: "LayoutGrid",
    groups: [
      {
        title: "Products & Category List Page",
        fields: [
          { k: "filterSidebar", label: "Filter (দাম অনুযায়ী ফিল্টার)", t: "bool", d: true },
          { k: "sortBy", label: "Product Sort By Section", t: "bool", d: true },
          { k: "categoryTitle", label: "Category Page Title", t: "bool", d: true },
          { k: "subCategories", label: "Category Page Sub Category Show", t: "bool", d: true },
          ...devices("cols", "Columns", [5, 3, 2]),
          { k: "ratio", label: "Product Image Aspect Ratio", t: "select", d: "1/1", o: RATIO },
          { k: "perPage", label: "Default Products per Page", t: "select", d: "24", o: [["12", "12"], ["20", "20"], ["24", "24 (Default)"], ["30", "30"], ["48", "48"], ["96", "96"]] },
        ],
      },
    ],
  },
  {
    key: "card", label: "Card Design", icon: "SquareMousePointer",
    groups: [
      {
        title: "Buttons",
        fields: [
          { k: "buttons", label: "Products Buttons Show or Hide", t: "select", d: "none", o: [["both", "Add To Cart & Buy Now"], ["cart", "Add To Cart Only"], ["buy", "Buy Now Only"], ["none", "No Buttons"]] },
          { k: "cartText", label: "Add To Cart Button text", t: "text", d: "কার্টে যোগ করুন" },
          { k: "buyText", label: "Buy Now Button text", t: "text", d: "অর্ডার করুন" },
          { k: "cartBg", label: "Add To Cart Background Color", t: "color", d: "#0f172a" },
          { k: "cartColor", label: "Add To Cart Text Color", t: "color", d: "#ffffff" },
          { k: "buyBg", label: "Buy Now Background Color", t: "color", d: "#0d9488" },
          { k: "buyColor", label: "Buy Now Text Color", t: "color", d: "#ffffff" },
          { k: "fullBlock", label: "Buttons Full Block", t: "bool", d: true },
        ],
      },
      {
        title: "Tags & Others",
        fields: [
          { k: "freeShipBg", label: "Free Shipping Background Color", t: "color", d: "#059669" },
          { k: "offBg", label: "Offer Discount Background Color", t: "color", d: "#e11d48" },
          { k: "freeShipTag", label: "Free Shipping Tag", t: "bool", d: true },
          { k: "discountPct", label: "Discount Percentage", t: "bool", d: true },
          { k: "rating", label: "Rating", t: "bool", d: true },
          { k: "maxPrice", label: "Max Price (কাটা দাম)", t: "bool", d: true },
          { k: "sku", label: "Product SKU", t: "bool", d: false },
          { k: "sold", label: "কতগুলো বিক্রি হয়েছে", t: "bool", d: true },
        ],
      },
    ],
  },
  {
    key: "details", label: "Details Page", icon: "FileText",
    groups: [
      {
        title: "Add To Cart and Buy Now Buttons",
        fields: [
          { k: "cartText", label: "Add To Cart Button text", t: "text", d: "কার্টে যোগ করুন" },
          { k: "buyText", label: "Buy Now Button text", t: "text", d: "এখনই অর্ডার করুন" },
          { k: "cartBg", label: "Add To Cart Background Color", t: "color", d: "#ffffff" },
          { k: "cartColor", label: "Add To Cart Text Color", t: "color", d: "#0d9488" },
          { k: "buyBg", label: "Buy Now Background Color", t: "color", d: "#0d9488" },
          { k: "buyColor", label: "Buy Now Text Color", t: "color", d: "#ffffff" },
          { k: "round", label: "Button Round (px)", t: "number", d: 8 },
          { k: "stickyMobile", label: "Mobile: Add To Cart & Buy Now Sticky", t: "bool", d: true },
          { k: "fullWidth", label: "Full Width Button", t: "bool", d: false },
        ],
      },
      {
        title: "Variation & Gallery",
        fields: [
          { k: "defaultVariant", label: "Default Variation Select", t: "bool", d: true },
          { k: "gallery", label: "Image Gallery On/Off", t: "bool", d: true },
          { k: "galleryLayout", label: "Image Gallery Layout", t: "select", d: "bottom", o: [["bottom", "নিচে থাম্বনেইল"], ["left", "বামে থাম্বনেইল"]] },
          { k: "tabs", label: "Description & Reviews tabs layout", t: "bool", d: false },
        ],
      },
      {
        title: "Share",
        fields: [
          { k: "shareFacebook", label: "Facebook share", t: "bool", d: true },
          { k: "shareTwitter", label: "Twitter share", t: "bool", d: false },
          { k: "shareLinkedin", label: "LinkedIn share", t: "bool", d: false },
          { k: "shareEmail", label: "Email share", t: "bool", d: false },
          { k: "shareWhatsapp", label: "WhatsApp share", t: "bool", d: true },
        ],
      },
      {
        title: "Related Products",
        fields: [
          { k: "related", label: "Related Products", t: "bool", d: true },
          { k: "relatedTitle", label: "Related Products Title", t: "text", d: "সম্পর্কিত পণ্য" },
          { k: "relatedLimit", label: "Products Limits", t: "number", d: 10 },
        ],
      },
      {
        title: "Call Now buttons",
        fields: [
          { k: "call1Text", label: "Button One Text", t: "text", d: "কল করুন" },
          { k: "call1Number", label: "Button One Mobile Number", t: "text", d: "" },
          { k: "call1Bg", label: "Button One Background", t: "color", d: "#1e293b" },
          { k: "call2Text", label: "Button Two Text", t: "text", d: "" },
          { k: "call2Number", label: "Button Two Mobile Number", t: "text", d: "" },
          { k: "call2Bg", label: "Button Two Background", t: "color", d: "#334155" },
        ],
      },
      {
        title: "Others Options",
        fields: [
          { k: "whatsappNumber", label: "Whatsapp button Number", t: "text", d: "" },
          { k: "whatsappText", label: "Whatsapp Button Text", t: "text", d: "WhatsApp এ অর্ডার" },
          { k: "messenger", label: "Messenger button: Facebook page username", t: "text", d: "" },
          { k: "messengerText", label: "Messenger Button Text", t: "text", d: "Messenger এ অর্ডার" },
          { k: "note", label: "Product Details Note", t: "html", d: "" },
        ],
      },
    ],
  },
  {
    key: "checkout", label: "Checkout", icon: "ShoppingBag",
    groups: [
      {
        title: "Checkout Page Settings",
        fields: [
          { k: "emailField", label: "Email Field", t: "bool", d: false },
          { k: "emailRequired", label: "Email Required", t: "bool", d: false },
          { k: "noteField", label: "Note Field", t: "bool", d: true },
          { k: "defaultZone", label: "Default Delivery Area", t: "select", d: "outside", o: [["outside", "ঢাকা সিটির বাইরে"], ["inside", "ঢাকা সিটির ভিতরে"], ["none", "কোনোটা না (কাস্টমার বাছাই করবে)"]] },
          { k: "radioArea", label: "Radio Layout for Area Select", t: "bool", d: true },
          { k: "coupon", label: "View Coupon Code", t: "bool", d: true },
          { k: "stickySubmit", label: "Sticky Submit button (mobile)", t: "bool", d: false },
          { k: "prefill", label: "Billing Details Prefill (আগের তথ্য মনে রাখবে)", t: "bool", d: true },
        ],
      },
      {
        title: "Labels",
        fields: [
          { k: "title", label: "Title", t: "text", d: "অর্ডার করতে নিচের তথ্যগুলো দিন" },
          { k: "billingTitle", label: "Billing Details Name", t: "text", d: "আপনার তথ্য" },
          { k: "nameLabel", label: "Name Label", t: "text", d: "আপনার নাম" },
          { k: "namePh", label: "Name Placeholder", t: "text", d: "সম্পূর্ণ নাম লিখুন" },
          { k: "phoneLabel", label: "Mobile Label", t: "text", d: "মোবাইল নম্বর" },
          { k: "phonePh", label: "Mobile Placeholder", t: "text", d: "01XXXXXXXXX" },
          { k: "emailLabel", label: "Email Label", t: "text", d: "ইমেইল" },
          { k: "districtLabel", label: "District Label", t: "text", d: "জেলা" },
          { k: "thanaLabel", label: "Thana Label", t: "text", d: "থানা / উপজেলা" },
          { k: "addressLabel", label: "Address Label", t: "text", d: "সম্পূর্ণ ঠিকানা" },
          { k: "addressPh", label: "Address Placeholder", t: "text", d: "বাসা/রোড, এলাকা, থানা, জেলা" },
          { k: "areaLabel", label: "Area label", t: "text", d: "ডেলিভারি এলাকা" },
          { k: "noteLabel", label: "Note Label", t: "text", d: "অর্ডার নোট (ঐচ্ছিক)" },
          { k: "subtotalLabel", label: "Sub Total Name", t: "text", d: "সাবটোটাল" },
          { k: "deliveryLabel", label: "Delivery Charge Name", t: "text", d: "ডেলিভারি চার্জ" },
          { k: "discountLabel", label: "Discount Name", t: "text", d: "ছাড়" },
          { k: "totalLabel", label: "Total Name", t: "text", d: "সর্বমোট" },
          { k: "buttonLabel", label: "Checkout Button Name", t: "text", d: "অর্ডার কনফার্ম করুন" },
        ],
      },
      {
        title: "Custom Fields",
        fields: [1, 2, 3, 4, 5].flatMap((n): Field[] => [
          { k: `custom${n}`, label: `Custom Field ${n} (লেবেল, খালি = বন্ধ)`, t: "text", d: "" },
          { k: `custom${n}Req`, label: `Custom Field ${n} Is Required?`, t: "bool", d: false },
        ]),
      },
    ],
  },
  {
    key: "thanks", label: "Thank You", icon: "PartyPopper",
    groups: [
      {
        title: "Thank You Page",
        fields: [
          { k: "message", label: "মেসেজ", t: "html", d: "প্রিয়, {name}\nআপনার অর্ডারটি গ্রহণ করা হয়েছে।\nআপনার অর্ডার নাম্বার - {orderID}\nএবং পণ্যের মূল্য - {totalAmount} টাকা\nধন্যবাদান্তে\n{MySite}", hint: "{name} {orderID} {totalAmount} {MySite} ব্যবহার করতে পারেন" },
        ],
      },
    ],
  },
  {
    key: "invoice", label: "Invoice", icon: "Receipt",
    groups: [
      {
        title: "Invoice",
        fields: [
          { k: "size", label: "Invoice Size", t: "select", d: "a4", o: [["a4", "A4 Size"], ["sticker", "Sticker Print (3 x 4 inch)"]] },
          { k: "labelWidth", label: "Label Width (inch, ঐচ্ছিক)", t: "text", d: "" },
          { k: "labelHeight", label: "Label Height (inch, ঐচ্ছিক)", t: "text", d: "" },
          { k: "company", label: "Company Name", t: "text", d: "" },
          { k: "note", label: "Invoice Note / Cash Memo Note", t: "textarea", d: "" },
          { k: "logo", label: "Invoice Logo", t: "image", d: "" },
          { k: "website", label: "Website URL", t: "text", d: "" },
          { k: "facebook", label: "Facebook URL", t: "text", d: "" },
          { k: "productImage", label: "Product Image", t: "bool", d: false },
          { k: "barcode", label: "Barcode", t: "bool", d: true },
          { k: "officeNote", label: "Office Note", t: "bool", d: false },
          { k: "sku", label: "Invoice Sku", t: "bool", d: false },
        ],
      },
    ],
  },
  {
    key: "tracking", label: "Tracking", icon: "Route",
    groups: [{ title: "Order Tracking", fields: [{ k: "downloadInvoice", label: "Download Invoice", t: "bool", d: true }] }],
  },
  {
    key: "look", label: "Theme Style", icon: "Palette",
    groups: [
      {
        title: "রং ও লেখা",
        fields: [
          { k: "preset", label: "Theme", t: "text", d: "", hide: true },
          { k: "text", label: "লেখার রং", t: "color", d: "#0f172a" },
          { k: "bg", label: "পেজের ব্যাকগ্রাউন্ড", t: "color", d: "#f8fafc" },
          { k: "cardBg", label: "কার্ডের ব্যাকগ্রাউন্ড", t: "color", d: "#ffffff" },
          { k: "headingFont", label: "হেডিং ফন্ট", t: "select", d: "same", o: [["same", "লেখার ফন্টের মতো"], ...FONTS] },
          { k: "corners", label: "কোনা (কার্ড, বাটন, ছবি)", t: "select", d: "theme", o: [["theme", "Basic › Theme Color এর মতো"], ["square", "Square (চারকোনা)"], ["soft", "Soft (হালকা গোল)"], ["round", "Round (বেশি গোল)"]] },
          ...devices("size", "লেখার সাইজ px", [16, 16, 16]),
          ...devices("width", "কনটেন্টের চওড়া px", [1280, 1024, 0]),
        ],
      },
    ],
  },
  {
    key: "popups", label: "Popups", icon: "PartyPopper",
    groups: [{ title: "Popups", fields: [{ k: "list", label: "Popups", t: "textarea", d: "", hide: true }] }],
  },
  {
    key: "css", label: "CSS", icon: "Code",
    groups: [{ title: "Custom CSS", fields: [{ k: "custom", label: "CSS (পুরো সাইটে লাগবে)", t: "textarea", d: "", ph: ".card { border-radius: 12px; }" }] }],
  },
];

type Val = string | number | boolean;
export type SfSection = Record<string, Val>;
export type Storefront = Record<string, SfSection>;

export const SF_DEFAULTS: Storefront = Object.fromEntries(
  SF_TABS.map((t) => [t.key, Object.fromEntries(t.groups.flatMap((g) => g.fields.map((f) => [f.k, f.d])))]),
);

/** Typed getters so storefront code reads `sf.str("card","buyText")` safely. */
export function sfReader(sf: Storefront) {
  const v = (tab: string, k: string) => sf[tab]?.[k] ?? SF_DEFAULTS[tab]?.[k];
  return {
    raw: sf,
    bool: (tab: string, k: string) => v(tab, k) === true,
    str: (tab: string, k: string) => String(v(tab, k) ?? ""),
    num: (tab: string, k: string) => Number(v(tab, k)) || 0,
  };
}
export type SfReader = ReturnType<typeof sfReader>;
