import {
  Hind_Siliguri, Poppins, Roboto, Montserrat, Open_Sans, Anek_Bangla, Noto_Sans_Bengali, Baloo_Da_2, Tiro_Bangla, Noto_Serif_Bengali, Galada, Mina, Atma,
  Inter, Lato, Playfair_Display, Oswald, DM_Sans, Manrope,
} from "next/font/google";

// Self-hosted at build time (served from the shop's own server, no Google request from shoppers).
// preload is off: a font file downloads only when the page actually uses that font, so PageSpeed stays high.
const siliguri = Hind_Siliguri({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--f-siliguri" });
const anek = Anek_Bangla({ display: "swap", preload: false, subsets: ["bengali", "latin"], variable: "--f-anek" });
const notosans = Noto_Sans_Bengali({ display: "swap", preload: false, subsets: ["bengali", "latin"], variable: "--f-notosans" });
const baloo = Baloo_Da_2({ display: "swap", preload: false, subsets: ["bengali", "latin"], variable: "--f-baloo" });
const tiro = Tiro_Bangla({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: "400", variable: "--f-tiro" });
const notoserif = Noto_Serif_Bengali({ display: "swap", preload: false, subsets: ["bengali", "latin"], variable: "--f-notoserif" });
const galada = Galada({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: "400", variable: "--f-galada" });
const mina = Mina({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: ["400", "700"], variable: "--f-mina" });
const atma = Atma({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: ["400", "600", "700"], variable: "--f-atma" });
const poppins = Poppins({ display: "swap", preload: false, subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--f-poppins" });
const roboto = Roboto({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-roboto" });
const montserrat = Montserrat({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-montserrat" });
const opensans = Open_Sans({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-opensans" });
const inter = Inter({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-inter" });
const lato = Lato({ display: "swap", preload: false, subsets: ["latin"], weight: ["400", "700"], variable: "--f-lato" });
const playfair = Playfair_Display({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-playfair" });
const oswald = Oswald({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-oswald" });
const dmsans = DM_Sans({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-dmsans" });
const manrope = Manrope({ display: "swap", preload: false, subsets: ["latin"], variable: "--f-manrope" });

const FONTS = { siliguri, anek, notosans, baloo, tiro, notoserif, galada, mina, atma, poppins, roboto, montserrat, opensans, inter, lato, playfair, oswald, dmsans, manrope } as const;

/** Class + CSS value for the chosen font; "system" (or unknown) uses no web font at all. */
export function fontFor(key: string): { className: string; family: string | null } {
  const f = FONTS[key as keyof typeof FONTS];
  if (!f) return { className: "", family: null };
  return { className: f.variable, family: `var(--f-${key}), system-ui, "Noto Sans Bengali", sans-serif` };
}
