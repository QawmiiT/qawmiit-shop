/** Popup builder entries, stored as JSON text in sf.popups.list. */
export type PopupDef = {
  id: string; on: boolean; title: string; text: string; image: string; link: string; button: string; coupon: string;
  trigger: "delay" | "exit" | "scroll"; delay: number; scroll: number;
  pages: "all" | "home" | "product" | "category" | "checkout" | "not-checkout";
  frequency: "session" | "day" | "week" | "always";
};
export const newPopup = (): PopupDef => ({
  id: Math.random().toString(36).slice(2, 9), on: true, title: "আজকের অফার", text: "", image: "", link: "/products", button: "এখনই দেখুন", coupon: "",
  trigger: "delay", delay: 5, scroll: 50, pages: "all", frequency: "session",
});
export function parsePopups(json: string): PopupDef[] {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
