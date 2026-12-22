import { PartyPopper } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { parsePopups, newPopup } from "@/lib/popups";
import { PageHead } from "@/components/admin/ui";
import { PopupBuilder } from "@/components/admin/popup-builder";
import { savePopups } from "../../../actions/site";

export const metadata = { title: "Popup builder" };

export default async function Page() {
  await requireAdmin("website");
  const s = await loadSettings();
  let list = parsePopups(sfReader(s.sf).str("popups", "list"));
  // carry the old single popup (Storefront Builder › Home) over the first time
  if (!list.length && s.popup.enabled) list = [{ ...newPopup(), id: "old", title: s.popup.title, text: s.popup.text, image: s.popup.image, link: s.popup.link, delay: s.popup.delaySeconds }];
  return (
    <div>
      <PageHead title="Popup builder" icon={PartyPopper} />
      <PopupBuilder initial={list} save={savePopups} />
    </div>
  );
}
