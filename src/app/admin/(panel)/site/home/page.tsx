import { House } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { q } from "@/lib/db";
import { homeBlocks } from "@/lib/home-blocks";
import { PageHead } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { HomeBuilder } from "@/components/admin/home-builder";
import { saveHomeBlocks, resetHomeBlocks } from "../../../actions/site";

export const metadata = { title: "Home page builder" };

export default async function Page() {
  await requireAdmin("website");
  const s = await loadSettings();
  const sf = sfReader(s.sf);
  const cats = await q<{ slug: string; name: string }>("SELECT slug, name FROM categories WHERE active ORDER BY parent_id IS NOT NULL, sort, name");
  return (
    <div>
      <PageHead title="Home page builder" icon={House}>
        {sf.str("home", "blocks") && <form action={resetHomeBlocks}><Submit className="btn btn-ghost" confirm="পুরনো (Storefront Builder › Home) সেটিংসে ফেরত যাবেন?">পুরনো লেআউটে ফেরত</Submit></form>}
      </PageHead>
      <HomeBuilder initial={homeBlocks(sf)} cats={cats} save={saveHomeBlocks} />
    </div>
  );
}
