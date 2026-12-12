import { Hind_Siliguri, Poppins, Roboto, Montserrat, Open_Sans } from "next/font/google";

// Self-hosted at build time; files download only for the font the store picks (preload off keeps PageSpeed high).
const siliguri = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--f-siliguri" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--f-poppins" });
const roboto = Roboto({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-roboto" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-montserrat" });
const opensans = Open_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-opensans" });

const FONTS = { siliguri, poppins, roboto, montserrat, opensans } as const;

/** Class + CSS value for the chosen font; "system" uses no web font at all. */
export function fontFor(key: string): { className: string; family: string | null } {
  const f = FONTS[key as keyof typeof FONTS];
  if (!f) return { className: "", family: null };
  return { className: f.variable, family: `var(--f-${key}), system-ui, "Noto Sans Bengali", sans-serif` };
}
