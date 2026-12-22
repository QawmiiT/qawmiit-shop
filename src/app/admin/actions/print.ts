"use server";
import { requireAdmin } from "@/lib/auth";
import { done, str } from "@/lib/admin";
import { loadSettings, saveSettingsSection } from "@/lib/settings";
import { findTpl } from "@/components/print/render";
import { CUSTOM_DEFAULT } from "@/components/print/kit";

/** Makes a template the default for its kind (invoice, sticker or voucher). */
export async function setPrintDefault(form: FormData) {
  await requireAdmin("settings");
  const t = findTpl(str(form, "id"));
  if (!t) throw new Error("টেমপ্লেট পাওয়া যায়নি");
  const s = await loadSettings();
  await saveSettingsSection("print", { ...s.print, [t.kind]: t.id });
  done("settings");
}

/** Saves the Customize options of one template; optionally makes it the default too. */
export async function savePrintCustom(id: string, json: string, makeDefault: boolean) {
  await requireAdmin("settings");
  const t = findTpl(id);
  if (!t || t.id === "classic") throw new Error("টেমপ্লেট পাওয়া যায়নি");
  const raw = JSON.parse(json) as Record<string, unknown>;
  const c: Record<string, unknown> = {};
  for (const [k, def] of Object.entries(CUSTOM_DEFAULT)) {
    const v = raw[k];
    if (typeof def === "boolean") c[k] = Boolean(v);
    else if (typeof def === "number") c[k] = Math.min(160, Math.max(60, Number(v) || 100));
    else c[k] = String(v ?? "").slice(0, k === "accent" ? 9 : 200);
  }
  if (c.accent && !/^#[0-9a-fA-F]{3,8}$/.test(String(c.accent))) c.accent = "";
  const s = await loadSettings();
  await saveSettingsSection("print", { ...s.print, ...(makeDefault ? { [t.kind]: t.id } : {}), custom: { ...s.print.custom, [id]: c } });
  done("settings");
}

export async function resetPrintCustom(form: FormData) {
  await requireAdmin("settings");
  const id = str(form, "id");
  const s = await loadSettings();
  const custom = { ...s.print.custom };
  delete custom[id];
  await saveSettingsSection("print", { ...s.print, custom });
  done("settings");
}
