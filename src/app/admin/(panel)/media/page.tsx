import { readdir, stat } from "fs/promises";
import path from "path";
import Link from "next/link";
import { Images } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { uploadDir } from "@/lib/uploads";
import { PageHead, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { MediaUpload, CopyLink } from "@/components/admin/media-tools";
import { deleteMedia } from "../../actions/v6";

export const metadata = { title: "Media Library" };
const PER = 60;
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${(n / 1024).toFixed(1)} KB`);

export default async function Page({ searchParams }: PageProps<"/admin/media">) {
  await requireAdmin("website");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const type = String(sp.type ?? "");
  const dir = uploadDir();
  const names = await readdir(dir).catch(() => [] as string[]);
  const files = (
    await Promise.all(
      names.filter((n) => /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(n)).map(async (n) => {
        const s = await stat(path.join(dir, n)).catch(() => null);
        return s ? { name: n, size: s.size, mtime: s.mtimeMs } : null;
      }),
    )
  ).filter((f): f is { name: string; size: number; mtime: number } => !!f && (type !== "gif" || f.name.toLowerCase().endsWith(".gif")))
    .sort((a, b) => b.mtime - a.mtime);
  const total = files.reduce((a, f) => a + f.size, 0);
  const pages = Math.max(1, Math.ceil(files.length / PER));
  const shown = files.slice((page - 1) * PER, page * PER);
  return (
    <div className="space-y-4">
      <PageHead title="Media Library" icon={Images}><MediaUpload /></PageHead>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/admin/media" className={`btn py-1.5 ${!type ? "btn-brand" : "btn-ghost"}`}>All Images</Link>
        <Link href="/admin/media?type=gif" className={`btn py-1.5 ${type === "gif" ? "btn-brand" : "btn-ghost"}`}>GIFs</Link>
        <span className="text-slate-500">{files.length}টি ছবি · মোট {kb(total)}</span>
      </div>
      {!shown.length ? <div className="card"><Empty text="কোনো ছবি নেই" /></div> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {shown.map((f) => (
            <div key={f.name} className="card p-2 space-y-1">
              <a href={`/uploads/${f.name}`} target="_blank" className="block aspect-square bg-slate-100 rounded overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/uploads/${f.name}`} alt="" loading="lazy" className="w-full h-full object-contain" />
              </a>
              <p className="text-[11px] text-slate-500 truncate" title={f.name}>{f.name}</p>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">{kb(f.size)}</span>
                <CopyLink url={`/uploads/${f.name}`} />
              </div>
              <form action={deleteMedia}><input type="hidden" name="name" value={f.name} /><Submit className="text-[11px] text-rose-600" confirm="এই ছবি কোনো প্রোডাক্ট/ব্যানারে থাকলে সেখান থেকেও হারিয়ে যাবে। ডিলিট করবেন?">ডিলিট</Submit></form>
            </div>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="flex gap-1 flex-wrap">{Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={`/admin/media?page=${p}${type ? `&type=${type}` : ""}`} className={`btn py-1 ${p === page ? "btn-brand" : "btn-ghost"}`}>{p}</Link>)}</div>
      )}
    </div>
  );
}
