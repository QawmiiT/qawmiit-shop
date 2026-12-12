import "server-only";
import { refresh, updateTag } from "next/cache";
import { DEFAULT_SETTINGS, loadSettings, saveSettingsSection, type Settings } from "./settings";

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const strOrNull = (f: FormData, k: string) => str(f, k) || null;
export const int = (f: FormData, k: string) => (str(f, k) === "" ? null : Math.round(Number(str(f, k))));
export const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
export const list = (f: FormData, k: string) => str(f, k).split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
export const dt = (f: FormData, k: string) => (str(f, k) ? new Date(str(f, k) + (str(f, k).length <= 16 ? "+06:00" : "")).toISOString() : null);

/** Invalidate storefront caches and re-render the current admin page. */
export function done(...tags: string[]) {
  for (const t of tags) updateTag(t);
  refresh();
}

/** Read a settings section from a form using the default settings' shape for types. Fields are named "a.b.c". */
export async function saveSectionFromForm(section: keyof Settings, f: FormData) {
  const current = (await loadSettings())[section];
  const walk = (def: unknown, cur: unknown, prefix: string): unknown => {
    if (def && typeof def === "object" && !Array.isArray(def)) {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(def)) out[k] = walk((def as Record<string, unknown>)[k], (cur as Record<string, unknown>)?.[k], `${prefix}.${k}`);
      return out;
    }
    if (typeof def === "boolean") return f.has(`${prefix}:present`) ? bool(f, prefix) : cur;
    if (!f.has(prefix)) return cur;
    if (typeof def === "number") return Number(str(f, prefix)) || 0;
    return str(f, prefix);
  };
  const value = walk(DEFAULT_SETTINGS[section], current, section);
  await saveSettingsSection(section, value);
  done("settings");
}

/** Returns a slug that is unique in `table`, ignoring the row with id `selfId`. */
export async function uniqueSlug(table: "products" | "categories" | "brands" | "pages" | "landing_pages" | "blog_posts" | "bundles", slug: string, selfId: number | null) {
  const { q } = await import("./db");
  let s = slug;
  for (let n = 2; n < 50; n++) {
    const r = await q(`SELECT 1 FROM ${table} WHERE slug = $1 AND id <> $2 LIMIT 1`, [s, selfId ?? 0]);
    if (!r.length) return s;
    s = `${slug}-${n}`;
  }
  return `${slug}-${Date.now().toString(36)}`;
}
