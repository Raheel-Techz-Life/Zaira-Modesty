'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Gift, LayoutDashboard, MessageSquareQuote, PencilLine, Plus, Sparkles, X } from 'lucide-react';

/**
 * Floating owner toolbar, shown on every shop page to the store owner only.
 * Deep-links straight into the dashboard's editors so nothing has to be hunted for.
 */
export default function OwnerBar() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const slug = pathname.startsWith('/products/') ? decodeURIComponent(pathname.split('/')[2] ?? '') : '';

  const links = [
    ...(slug ? [{ href: `/admin?tab=products&edit=${encodeURIComponent(slug)}`, label: 'Edit this product', icon: PencilLine, primary: true }] : []),
    { href: '/admin?tab=assistant', label: 'Add with AI (photos + a line)', icon: Sparkles, primary: !slug },
    { href: '/admin?tab=products&new=abaya', label: 'Add abaya', icon: Plus },
    { href: '/admin?tab=products&new=accessory', label: 'Add accessory', icon: Plus },
    { href: '/admin?tab=products&new=hamper', label: 'Make a hamper', icon: Gift },
    { href: '/admin?tab=homepage', label: 'Edit homepage & testimonials', icon: MessageSquareQuote },
    { href: '/admin', label: 'Owner dashboard', icon: LayoutDashboard },
  ];

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
      {open && (
        <nav aria-label="Owner tools" className="w-64 animate-scale-in overflow-hidden rounded-[22px] border border-line bg-white p-2 shadow-lift">
          <p className="px-3 pb-1 pt-2 text-[10.5px] uppercase tracking-[.2em] text-muted">Owner tools</p>
          {links.map(({ href, label, icon: Icon, primary }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px] transition ${primary ? 'bg-cocoa text-ivory hover:bg-ink' : 'text-ink hover:bg-cream'}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
        </nav>
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex h-12 items-center gap-2 rounded-full bg-ink px-4 text-[13.5px] text-ivory shadow-lift transition hover:bg-clay active:scale-95">
        {open ? <X size={17} /> : <PencilLine size={17} />} {open ? 'Close' : 'Edit store'}
      </button>
    </div>
  );
}
