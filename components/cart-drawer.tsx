'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useEffect } from 'react';
import { Gift, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from './cart-provider';
import { money } from '@/lib/products';

export default function CartDrawer() {
  const { items, count, subtotal, drawerOpen, closeDrawer, setQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') closeDrawer(); };
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close bag" onClick={closeDrawer} className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" />
      <aside role="dialog" aria-modal="true" aria-labelledby="bag-title" className="absolute inset-y-0 right-0 flex w-full max-w-[440px] animate-slide-in flex-col bg-ivory shadow-lift">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div>
            <h2 id="bag-title" className="font-serif text-[28px] leading-none">Your bag</h2>
            <p className="mt-1.5 text-[12px] text-muted">{count} {count === 1 ? 'piece' : 'pieces'}</p>
          </div>
          <button type="button" onClick={closeDrawer} className="icon-btn" aria-label="Close bag"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cream"><ShoppingBag size={28} strokeWidth={1.3} className="text-taupe" /></span>
              <p className="mt-5 font-serif text-2xl">Your bag is waiting</p>
              <p className="mt-2 max-w-[240px] text-[13px] text-muted">Find an abaya that feels like you, or put together a gift.</p>
              <Link href="/collections" onClick={closeDrawer} className="btn-primary mt-6">Start shopping</Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map(({ id, qty, size, product }) => (
                <li key={id} className="flex gap-4 py-4">
                  <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="shrink-0 overflow-hidden rounded-xl bg-cream">
                    <img src={product.image} alt="" className="h-28 w-[86px] object-cover transition duration-500 hover:scale-105" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] uppercase tracking-[.16em] text-clay">{product.kind === 'hamper' ? <span className="inline-flex items-center gap-1"><Gift size={11} /> Gift hamper</span> : product.category}</p>
                        <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="mt-0.5 block truncate font-serif text-[19px] leading-tight text-ink">{product.name}</Link>
                        {(product.color || size) && <p className="mt-0.5 text-[12px] text-muted">{[product.color, size && `Size ${size}`].filter(Boolean).join(' · ')}</p>}
                      </div>
                      <button type="button" onClick={() => removeItem(id)} className="p-1 text-muted transition hover:text-clay" aria-label={`Remove ${product.name}`}><Trash2 size={15} /></button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-full border border-line bg-white">
                        <button type="button" onClick={() => setQuantity(id, qty - 1)} className="p-2.5 text-cocoa hover:text-clay" aria-label="Decrease quantity"><Minus size={13} /></button>
                        <span className="w-6 text-center text-[13px] tabular-nums">{qty}</span>
                        <button type="button" onClick={() => setQuantity(id, qty + 1)} disabled={qty >= 10} className="p-2.5 text-cocoa hover:text-clay disabled:opacity-30" aria-label="Increase quantity"><Plus size={13} /></button>
                      </div>
                      <p className="text-[14px] font-medium tabular-nums">{money(product.price * qty)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-line bg-white px-6 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-baseline justify-between">
              <span className="text-[14px] text-cocoa-soft">Subtotal</span>
              <span className="font-serif text-[26px] tabular-nums">{money(subtotal)}</span>
            </div>
            <p className="mt-1 text-[12px] text-muted">Delivery is calculated at checkout.</p>
            <Link href="/checkout" onClick={closeDrawer} className="btn-primary mt-4 w-full">Checkout securely</Link>
            <button type="button" onClick={closeDrawer} className="mt-2 w-full py-2 text-[13px] text-muted hover:text-ink">Continue shopping</button>
          </div>
        )}
      </aside>
    </div>
  );
}
