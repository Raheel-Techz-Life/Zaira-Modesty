'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useState } from 'react';
import { Gift, Plus, X } from 'lucide-react';
import { useCart } from './cart-provider';
import { money, type Product } from '@/lib/products';

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { addItem } = useCart();
  const [picking, setPicking] = useState(false);
  const hasSizes = product.sizes.length > 0;
  const hoverImage = product.gallery.find((src) => src !== product.image);
  const discount = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[2/3] overflow-hidden rounded-[14px] bg-cream sm:rounded-[18px]">
        <Link href={`/products/${product.slug}`} aria-label={product.name} className="absolute inset-0">
          <img src={product.image} alt={product.name} loading={priority ? 'eager' : 'lazy'}
            className={`h-full w-full object-cover transition duration-[900ms] ease-out group-hover:scale-[1.06] ${hoverImage ? 'group-hover:opacity-0' : ''}`} />
          {hoverImage && (
            <img src={hoverImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition duration-[900ms] ease-out group-hover:scale-100 group-hover:opacity-100" />
          )}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
          {product.kind === 'hamper' && <span className="inline-flex items-center gap-1 rounded-full bg-clay px-2.5 py-1 text-[10.5px] font-medium text-white"><Gift size={11} /> Gift box</span>}
          {discount > 0 && <span className="rounded-full bg-ink px-2.5 py-1 text-[10.5px] font-medium text-white">−{discount}%</span>}
          {product.badge && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10.5px] font-medium text-cocoa backdrop-blur">{product.badge}</span>}
        </div>
        {!product.inStock && (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-white/90 py-2.5 text-center text-[12px] text-muted backdrop-blur">Sold out</span>
        )}
        {product.inStock && picking && (
          <div className="absolute inset-x-2 bottom-2 animate-scale-in rounded-2xl bg-white/95 p-2.5 shadow-lift backdrop-blur sm:inset-x-3 sm:bottom-3">
            <div className="flex items-center justify-between px-1">
              <p className="text-[10.5px] uppercase tracking-[.16em] text-muted">Choose size</p>
              <button type="button" onClick={() => setPicking(false)} aria-label="Close sizes" className="p-1 text-muted"><X size={14} /></button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {product.sizes.map((size) => (
                <button key={size} type="button" onClick={() => { addItem(product, 1, size); setPicking(false); }}
                  className="min-h-[36px] min-w-[40px] rounded-lg border border-line bg-white px-2 text-[13px] text-ink transition hover:border-cocoa hover:bg-cocoa hover:text-ivory">{size}</button>
              ))}
            </div>
          </div>
        )}
        {product.inStock && !picking && (
          <button type="button" onClick={() => (hasSizes ? setPicking(true) : addItem(product))} aria-label={hasSizes ? `Choose a size for ${product.name}` : `Add ${product.name} to bag`}
            className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center gap-2 overflow-hidden rounded-full bg-white/95 sm:bottom-3 sm:right-3 sm:h-11 sm:w-auto sm:px-3.5 text-[12.5px] text-cocoa shadow-soft backdrop-blur transition-all duration-300 hover:bg-cocoa hover:text-ivory md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
            <Plus size={16} /> <span className="hidden sm:inline">{hasSizes ? 'Quick add' : 'Add to bag'}</span>
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-1 px-0.5 sm:mt-4 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-1">
        <div className="min-w-0">
          <p className="truncate text-[10px] uppercase tracking-[.14em] text-muted sm:text-[10.5px] sm:tracking-[.18em]">{product.category}{product.color ? ` · ${product.color}` : ''}</p>
          <h3 className="mt-0.5 line-clamp-2 font-serif text-[18px] leading-tight text-ink sm:mt-1 sm:text-[22px]">
            <Link href={`/products/${product.slug}`} className="transition hover:text-clay">{product.name}</Link>
          </h3>
        </div>
        <div className="flex shrink-0 items-baseline gap-2 sm:block sm:pt-4 sm:text-right">
          <p className="text-[15px] font-medium tabular-nums text-ink">{money(product.price)}</p>
          {product.compareAt && <p className="text-[12px] tabular-nums text-muted line-through">{money(product.compareAt)}</p>}
        </div>
      </div>
    </article>
  );
}
