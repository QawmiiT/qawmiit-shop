/** Code 128 (set B) barcode as inline SVG: no library, prints crisp. */
const P = "212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112".split(",");

export function Barcode({ value, height = 40, full = false }: { value: string; height?: number; full?: boolean }) {
  const codes = [104];
  for (const ch of value) {
    const c = ch.charCodeAt(0) - 32;
    if (c >= 0 && c < 95) codes.push(c);
  }
  const check = codes.reduce((a, c, i) => a + c * (i || 1), 0) % 103;
  codes.push(check, 106);
  const widths = codes.flatMap((c) => P[c].split("").map(Number));
  const total = widths.reduce((a, b) => a + b, 0) + 20;
  let x = 10;
  const bars: React.ReactNode[] = [];
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y={0} width={w} height={height} />);
    x += w;
  });
  return (
    <svg viewBox={`0 0 ${total} ${height}`} width={full ? "100%" : total * 1.2} height={height} preserveAspectRatio={full ? "none" : undefined} role="img" aria-label={value} className="max-w-full">
      <g fill="#000">{bars}</g>
    </svg>
  );
}
