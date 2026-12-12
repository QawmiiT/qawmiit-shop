/** Tiny, safe Markdown → HTML (headings, lists, bold, italic, links, paragraphs). HTML in the source is escaped. */
export function markdown(src: string) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2" class="text-brand underline">$1</a>');
  const out: string[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { out.push(`<ul>${list.join("")}</ul>`); list = []; } };
  for (const line of src.split(/\r?\n/)) {
    const t = line.trim();
    if (/^[-*] /.test(t)) { list.push(`<li>${inline(t.slice(2))}</li>`); continue; }
    flush();
    if (!t) continue;
    const h = t.match(/^(#{2,4}) (.*)$/);
    out.push(h ? `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>` : `<p>${inline(t)}</p>`);
  }
  flush();
  return out.join("\n");
}
