'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChevronRight, Gift, Minus, Plus, RotateCcw, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { useCart } from './cart-provider';
import CustomerPhotoReviews from './customer-photo-reviews';
import ProductCard from './product-card';
import type { CustomerImageReview } from '@/lib/review-shared';
import { money, type Product } from '@/lib/products';

export default function ProductDetail({
  product, bundleItems, partOfHampers, related, reviews, reviewsEnabled,
}: {
  product: Product;
  bundleItems: Product[];
  partOfHampers: Product[];
  related: Product[];
  reviews: CustomerImageReview[];
  reviewsEnabled: boolean;
}) {
  const { addItem, openDrawer } = useCart();
  const router = useRouter();
  const images = [product.image, ...product.gallery.filter((src) => src !== product.image)];
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const bundleValue = bundleItems.reduce((sum, item) => sum + item.price, 0);
  const savings = product.kind === 'hamper' && bundleValue > product.price ? bundleValue - product.price : 0;
  const discount = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const details = [
    product.fabric && { title: product.kind === 'accessory' ? 'Material' : 'Fabric & feel', body: product.fabric },
    product.wearInstructions && { title: product.kind === 'accessory' ? 'How to use' : 'How to wear', body: product.wearInstructions },
    product.careInstructions && { title: 'Care guide', body: product.careInstructions },
    { title: 'Delivery & payment', body: 'Packed by hand and shipped across India. Delivery charges are shown at checkout before you pay. Payments are secured by Razorpay (UPI, cards, net banking, wallets).' },
  ].filter(Boolean) as { title: string; body: string }[];

  return (
    <main>
      <div className="container-x pt-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight size={13} />
          <Link href={`/collections?kind=${product.kind}`} className="hover:text-ink">{product.kind === 'hamper' ? 'Gift hampers' : product.kind === 'accessory' ? 'Accessories' : 'Hijabs'}</Link><ChevronRight size={13} />
          <span className="truncate text-ink">{product.name}</span>
        </nav>
      </div>

      <section className="container-x mt-6 grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        {/* Gallery */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row">
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto sm:flex-col sm:overflow-visible">
              {images.map((src, i) => (
                <button key={src} type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`}
                  className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${i === active ? 'border-cocoa' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={src} alt="" className="h-24 w-[76px] object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="relative flex-1 overflow-hidden rounded-[28px] bg-cream lg:sticky lg:top-24 lg:self-start"
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onMouseLeave={() => setZoom(null)}>
            <img key={images[active]} src={images[active]} alt={product.name}
              className="aspect-[4/5] w-full animate-fade-in object-cover transition-transform duration-300"
              style={zoom ? { transform: 'scale(1.6)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
              {product.kind === 'hamper' && <span className="inline-flex items-center gap-1.5 rounded-full bg-clay px-3 py-1.5 text-[12px] text-white"><Gift size={13} /> Gift hamper</span>}
              {discount > 0 && <span className="w-fit rounded-full bg-ink px-3 py-1.5 text-[12px] text-white">Save {discount}%</span>}
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="lg:pt-4">
          <p className="eyebrow">{product.category}{product.pattern ? ` · ${product.pattern}` : ''}</p>
          <h1 className="h-display mt-3 text-[44px] sm:text-[56px]">{product.name}</h1>
          {reviews.length > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink">
              <span className="flex text-clay">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={14} fill={s <= Math.round(avgRating) ? 'currentColor' : 'none'} />)}</span>
              {avgRating.toFixed(1)} · {reviews.length} photo {reviews.length === 1 ? 'review' : 'reviews'}
            </a>
          )}
          <div className="mt-5 flex items-baseline gap-3">
            <p className="font-serif text-[36px] tabular-nums">{money(product.price)}</p>
            {product.compareAt && <p className="text-[18px] tabular-nums text-muted line-through">{money(product.compareAt)}</p>}
          </div>
          {savings > 0 && <p className="mt-1 text-[14px] text-sage">Worth {money(bundleValue)} separately — you save {money(savings)}</p>}
          <p className="mt-5 whitespace-pre-line text-[15.5px] leading-[1.8] text-cocoa-soft">{product.description}</p>

          {(product.color || product.fabric) && (
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {product.color && <div className="rounded-2xl bg-cream/70 p-4"><dt className="text-[11px] uppercase tracking-[.16em] text-muted">Colour</dt><dd className="mt-1 text-[15px]">{product.color}</dd></div>}
              {product.fabric && <div className="rounded-2xl bg-cream/70 p-4"><dt className="text-[11px] uppercase tracking-[.16em] text-muted">{product.kind === 'accessory' ? 'Material' : 'Fabric'}</dt><dd className="mt-1 line-clamp-2 text-[15px]">{product.fabric}</dd></div>}
            </dl>
          )}

          {bundleItems.length > 0 && (
            <div className="mt-6 rounded-[22px] border border-line bg-white p-5">
              <p className="flex items-center gap-2 text-[13px] font-medium text-ink"><Gift size={16} className="text-clay" /> What&apos;s inside this hamper</p>
              <ul className="mt-4 space-y-3">
                {bundleItems.map((item) => (
                  <li key={item.id}>
                    <Link href={`/products/${item.slug}`} className="group flex items-center gap-3">
                      <img src={item.image} alt="" className="h-14 w-12 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] group-hover:text-clay">{item.name}</span><span className="text-[12px] text-muted">{item.category}</span></span>
                      <span className="text-[13px] tabular-nums text-muted">{money(item.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-[52px] items-center rounded-full border border-line bg-white">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 text-cocoa hover:text-clay" aria-label="Decrease quantity"><Minus size={15} /></button>
              <span className="w-8 text-center tabular-nums">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} className="px-4 text-cocoa hover:text-clay" aria-label="Increase quantity"><Plus size={15} /></button>
            </div>
            <button type="button" disabled={!product.inStock} onClick={() => { addItem(product, qty); openDrawer(); }} className="btn-primary h-[52px] flex-1">
              {product.inStock ? <>Add to bag · {money(product.price * qty)}</> : 'Sold out'}
            </button>
          </div>
          {product.inStock && (
            <button type="button" onClick={() => { addItem(product, qty); router.push('/checkout'); }} className="btn-outline mt-3 h-[52px] w-full">Buy it now</button>
          )}

          <ul className="mt-8 grid grid-cols-3 gap-3 text-center text-[12px] text-muted">
            <li className="rounded-2xl border border-line p-3"><Truck size={18} className="mx-auto mb-1.5 text-clay" />Pan-India delivery</li>
            <li className="rounded-2xl border border-line p-3"><ShieldCheck size={18} className="mx-auto mb-1.5 text-clay" />Secure Razorpay</li>
            <li className="rounded-2xl border border-line p-3"><RotateCcw size={18} className="mx-auto mb-1.5 text-clay" />Help on WhatsApp/IG</li>
          </ul>

          <div className="mt-8 divide-y divide-line border-y border-line">
            {details.map((d, i) => (
              <details key={d.title} open={i === 0} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] text-ink">
                  {d.title}<Plus size={16} className="transition group-open:rotate-45" />
                </summary>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-7 text-muted">{d.body}</p>
              </details>
            ))}
          </div>

          {product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((tag) => <Link key={tag} href={`/collections?q=${encodeURIComponent(tag)}`} className="rounded-full bg-cream px-3 py-1.5 text-[12px] text-cocoa-soft hover:bg-sand">#{tag}</Link>)}
            </div>
          )}

          {partOfHampers.length > 0 && (
            <Link href={`/products/${partOfHampers[0].slug}`} className="mt-6 flex items-center gap-4 rounded-[22px] bg-cocoa p-4 text-ivory transition hover:bg-cocoa-soft">
              <img src={partOfHampers[0].image} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <span className="flex-1"><span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[.16em] text-taupe"><Sparkles size={12} /> Also in a gift hamper</span><span className="mt-1 block font-serif text-[20px]">{partOfHampers[0].name}</span></span>
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      </section>

      <div id="reviews" className="scroll-mt-24">
        <CustomerPhotoReviews productId={product.id} productSlug={product.slug} reviews={reviews} enabled={reviewsEnabled} />
      </div>

      {related.length > 0 && (
        <section className="container-x py-16">
          <p className="eyebrow">You may also like</p>
          <h2 className="h-section mt-3">Pairs beautifully with</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}
