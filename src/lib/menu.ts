export type MenuItem = { label: string; href: string; children: { label: string; href: string }[] };

/** "Label | /link" per line; lines starting with "-" are sub-items of the previous top item. */
export function parseMenu(text: string): MenuItem[] | null {
  const out: MenuItem[] = [];
  for (const raw of (text || "").split("\n")) {
    const sub = /^\s*[-–]/.test(raw);
    const [label, href] = raw.replace(/^\s*[-–]\s*/, "").split("|").map((x) => x.trim());
    if (!label) continue;
    const item = { label, href: href || "#" };
    if (sub && out.length) out[out.length - 1].children.push(item);
    else out.push({ ...item, children: [] });
  }
  return out.length ? out : null;
}

/** Category slugs in menu order (top items followed by their sub-items). */
export function menuCategorySlugs(text: string): string[] {
  const out: string[] = [];
  for (const m of parseMenu(text) ?? []) {
    for (const it of [m, ...m.children]) {
      const slug = it.href.match(/^\/category\/([^/?#]+)/)?.[1];
      if (slug && !out.includes(slug)) out.push(decodeURIComponent(slug));
    }
  }
  return out;
}
