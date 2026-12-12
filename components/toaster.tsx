'use client';
/* eslint-disable @next/next/no-img-element */

import { Check, X } from 'lucide-react';
import { useCart } from './cart-provider';

export default function Toaster() {
  const { toast, dismissToast, openDrawer, drawerOpen } = useCart();
  if (!toast || drawerOpen) return null;
  return (
    <div role="status" key={toast.id} className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-1/2 z-[60] lg:bottom-5 w-[calc(100%-2.5rem)] max-w-sm -translate-x-1/2 animate-fade-up sm:left-auto sm:right-6 sm:translate-x-0">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 pr-2 shadow-lift">
        {toast.image ? <img src={toast.image} alt="" className="h-14 w-11 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/15 text-sage"><Check size={18} /></span>}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[.16em] text-sage"><Check size={12} /> Added</p>
          <p className="truncate text-[13.5px] text-ink">{toast.title.replace(' added to your bag', '')}</p>
        </div>
        <button type="button" onClick={() => { openDrawer(); dismissToast(); }} className="rounded-full bg-cocoa px-3.5 py-2 text-[12px] text-ivory transition hover:bg-clay">View bag</button>
        <button type="button" onClick={dismissToast} aria-label="Dismiss" className="p-1.5 text-muted hover:text-ink"><X size={15} /></button>
      </div>
    </div>
  );
}
