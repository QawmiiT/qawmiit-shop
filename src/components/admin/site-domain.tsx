import { headers } from "next/headers";

/** The domain this install is running on, taken from the request (no config needed per site). */
export async function siteDomain() {
  const h = await headers();
  const raw = h.get("x-forwarded-host") || h.get("host") || "";
  return raw.split(",")[0].trim().replace(/:\d+$/, "").replace(/^www\./, "").toLowerCase() || "admin";
}

export async function SiteDomain({ className }: { className?: string }) {
  return <span className={className}>{await siteDomain()}</span>;
}

/** Website logo (or favicon) + domain, for the admin top bar / sidebar / login. */
export async function SiteBrand({ className, imgClass = "h-6", fallbackIcon, twoLine }: { className?: string; imgClass?: string; fallbackIcon?: React.ReactNode; twoLine?: boolean }) {
  const [{ getPublicSettings }, domain] = await Promise.all([import("@/lib/settings"), siteDomain()]);
  const s = await getPublicSettings();
  const src = s.store.logo || s.store.favicon;
  return (
    <span className={`flex items-center gap-2 min-w-0 ${className ?? ""}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={s.store.name} className={`${imgClass} w-auto max-w-24 object-contain shrink-0 rounded`} />
      ) : (fallbackIcon ?? (twoLine ? <span className="h-9 w-9 shrink-0 grid place-items-center rounded bg-teal-600 font-extrabold">{(s.store.name || domain).slice(0, 1).toUpperCase()}</span> : null))}
      {twoLine ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-bold">{s.store.name}</span>
          <span className="block truncate text-xs font-normal opacity-70">{domain}</span>
        </span>
      ) : <span className="truncate">{domain}</span>}
    </span>
  );
}
