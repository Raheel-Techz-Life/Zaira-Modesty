import Link from 'next/link';
import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getStorefrontContent } from '@/lib/storefront-content';
import { POLICY_LINKS } from '@/lib/policies';

export const metadata = { title: 'Contact us | Zaira Modesty' };

export default async function ContactPage() {
  const c = await getStorefrontContent();
  const whatsapp = c.contactPhone.replace(/[^0-9]/g, '');
  const waNumber = whatsapp.length === 10 ? `91${whatsapp}` : whatsapp;
  const rows = [
    c.contactEmail && { icon: Mail, label: 'Email', value: c.contactEmail, href: `mailto:${c.contactEmail}` },
    c.contactPhone && { icon: Phone, label: 'Phone', value: c.contactPhone, href: `tel:${c.contactPhone.replace(/\s/g, '')}` },
    waNumber && { icon: MessageCircle, label: 'WhatsApp', value: 'Message us on WhatsApp', href: `https://wa.me/${waNumber}` },
    c.instagramUrl && { icon: Instagram, label: 'Instagram', value: 'DM us on Instagram', href: c.instagramUrl },
    c.businessAddress && { icon: MapPin, label: 'Address', value: c.businessAddress, href: '' },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string }[];

  return (
    <main className="container-x py-8 sm:py-14">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">We&apos;re here to help</p>
        <h1 className="h-display mt-3 text-[40px] sm:text-[56px]">Contact us</h1>
        <p className="mt-4 text-[16px] leading-8 text-muted">Questions about an order, sizing, fabrics or a custom gift hamper? Message us — we usually reply within a day.</p>
      </div>
      <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
        {rows.map(({ icon: Icon, label, value, href }) => {
          const inner = (
            <>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream text-clay"><Icon size={19} /></span>
              <span className="min-w-0"><span className="block text-[11px] uppercase tracking-[.16em] text-muted">{label}</span><span className="block whitespace-pre-line break-words text-[15px] text-ink">{value}</span></span>
            </>
          );
          return href
            ? <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-soft">{inner}</a>
            : <div key={label} className="card flex items-center gap-4 p-5 sm:col-span-2">{inner}</div>;
        })}
        {rows.length === 0 && <p className="card p-6 text-center text-muted sm:col-span-2">Contact details are being added. Please check back soon.</p>}
      </div>
      {c.legalName && <p className="mt-8 text-center text-[13px] text-muted">Zaira Modesty is run by {c.legalName}.</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {POLICY_LINKS.map((p) => <Link key={p.slug} href={`/policies/${p.slug}`} className="chip">{p.label}</Link>)}
      </div>
    </main>
  );
}
