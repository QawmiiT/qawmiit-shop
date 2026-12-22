import { Phone, Mail, MapPin } from "lucide-react";
import { getPublicSettings } from "@/lib/settings";
import { ContactForm } from "@/components/shop/contact-form";

export const metadata = { title: "যোগাযোগ" };

export default async function Page() {
  const s = await getPublicSettings();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 grid md:grid-cols-[1fr_1.4fr] gap-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">যোগাযোগ</h1>
        {s.store.phone && <p className="flex items-center gap-2"><Phone size={18} className="text-brand" /> <a href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>}
        {s.store.email && <p className="flex items-center gap-2"><Mail size={18} className="text-brand" /> {s.store.email}</p>}
        {s.store.address && <p className="flex items-start gap-2"><MapPin size={18} className="text-brand shrink-0 mt-0.5" /> {s.store.address}</p>}
      </div>
      <div className="space-y-4">
        <ContactForm />
        <ContactForm kind="phone" title="ফোন নম্বর দিন, আমরা কল করব" />
      </div>
    </div>
  );
}
