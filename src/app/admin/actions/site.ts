"use server";
import { q, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { done, str } from "@/lib/admin";
import { loadSettings, saveSettingsSection, type Settings } from "@/lib/settings";
import { THEMES } from "@/lib/themes";
import { parseBlocks } from "@/lib/home-blocks";

type Sf = Settings["sf"];
const setSf = (sf: Sf, tab: string, patch: Record<string, string | number | boolean>) => {
  sf[tab] = { ...(sf[tab] ?? {}), ...patch };
};

async function backup(s: Settings) {
  await q("INSERT INTO app_secrets(`key`, value) VALUES ('theme_backup', $1) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ theme: s.theme, sf: s.sf })]);
}

/** Applies a ready theme. The current look is kept so "Undo" can bring it back. */
export async function applyTheme(form: FormData) {
  await requireAdmin("website");
  const t = THEMES.find((x) => x.key === str(form, "key"));
  if (!t) throw new Error("থিম পাওয়া যায়নি");
  const s = await loadSettings();
  await backup(s);
  const sf = structuredClone(s.sf);
  setSf(sf, "look", { preset: t.key, text: t.colors.text, bg: t.colors.bg, cardBg: t.colors.cardBg, headingFont: t.headingFont, corners: t.corners });
  setSf(sf, "basic", { font: t.font });
  setSf(sf, "header", { layout: t.header.layout, bg: t.header.bg, text: t.header.text });
  if (form.get("home") === "on") setSf(sf, "home", { blocks: JSON.stringify(t.home) });
  await saveSettingsSection("sf", sf);
  await saveSettingsSection("theme", { ...s.theme, primary: t.colors.primary, accent: t.colors.accent });
  done("settings");
}

export async function undoTheme() {
  await requireAdmin("website");
  const row = await one<{ value: string }>("SELECT value FROM app_secrets WHERE `key` = 'theme_backup'");
  if (!row) return;
  const b = JSON.parse(row.value) as { theme: Settings["theme"]; sf: Sf };
  await saveSettingsSection("sf", b.sf);
  await saveSettingsSection("theme", b.theme);
  await q("DELETE FROM app_secrets WHERE `key` = 'theme_backup'");
  done("settings");
}

/** Theme Style page: colours, fonts, size, corners and width in one save. */
export async function saveLook(form: FormData) {
  await requireAdmin("website");
  const s = await loadSettings();
  const sf = structuredClone(s.sf);
  const n = (k: string) => Number(str(form, k)) || 0;
  setSf(sf, "look", {
    text: str(form, "text"), bg: str(form, "bg"), cardBg: str(form, "cardBg"), headingFont: str(form, "headingFont") || "same", corners: str(form, "corners") || "theme",
    sizeDesktop: n("sizeDesktop"), sizeTablet: n("sizeTablet"), sizeMobile: n("sizeMobile"), widthDesktop: n("widthDesktop"), widthTablet: n("widthTablet"), widthMobile: 0,
  });
  setSf(sf, "basic", { font: str(form, "font") || "system" });
  await saveSettingsSection("sf", sf);
  await saveSettingsSection("theme", { ...s.theme, primary: str(form, "primary") || s.theme.primary, accent: str(form, "accent") || s.theme.accent });
  done("settings");
}

export async function saveHomeBlocks(json: string) {
  await requireAdmin("website");
  if (!parseBlocks(json)) throw new Error("ভুল ডাটা");
  const s = await loadSettings();
  const sf = structuredClone(s.sf);
  setSf(sf, "home", { blocks: json });
  await saveSettingsSection("sf", sf);
  done("settings", "products");
}

export async function resetHomeBlocks() {
  await requireAdmin("website");
  const s = await loadSettings();
  const sf = structuredClone(s.sf);
  setSf(sf, "home", { blocks: "" });
  await saveSettingsSection("sf", sf);
  done("settings");
}

export async function savePopups(json: string) {
  await requireAdmin("website");
  const v = JSON.parse(json);
  if (!Array.isArray(v)) throw new Error("ভুল ডাটা");
  const s = await loadSettings();
  const sf = structuredClone(s.sf);
  setSf(sf, "popups", { list: JSON.stringify(v.slice(0, 10)) });
  await saveSettingsSection("sf", sf);
  done("settings");
}
